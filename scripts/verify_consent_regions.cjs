const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const puppeteer = require('puppeteer');

const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.CONSENT_CHECK_PORT || 4184);
const TIMEZONES = [
  { tz: 'Europe/Berlin', expectedStrict: true },
  { tz: 'Europe/London', expectedStrict: true },
  { tz: 'Europe/Paris', expectedStrict: true },
  { tz: 'Asia/Kathmandu', expectedStrict: false },
  { tz: 'America/New_York', expectedStrict: false },
  { tz: 'UTC', expectedStrict: true },
];

function resolveChromePath() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const localCache = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';
  if (fs.existsSync(localCache)) return localCache;
  return undefined;
}

function createStaticServer() {
  const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
  };

  return http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-cache');
    if (req.url.startsWith('/api/cms')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ data: null, updatedAt: null }));
    }
    if (req.url.startsWith('/api/reviews')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ reviews: [], rating: 3.7, count: 3 }));
    }
    if (req.url.startsWith('/api/')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ status: 'ok' }));
    }

    let urlPath = decodeURIComponent(req.url.split('?')[0]);
    if (urlPath === '/') urlPath = '/index.html';
    let filePath = path.join(DIST_DIR, urlPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      const c = path.join(filePath, 'index.html');
      if (fs.existsSync(c)) filePath = c;
    } else if (!fs.existsSync(filePath)) {
      filePath = path.join(DIST_DIR, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    let data = fs.readFileSync(filePath);
    if (ext === '.html') {
      data = Buffer.from(
        data.toString('utf-8').replace(/<meta\s+http-equiv=["']Content-Security-Policy["']\s+content=["']upgrade-insecure-requests["']\s*\/?>/gi, ''),
        'utf-8'
      );
    }
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

function summarizeIcs(entries) {
  if (!entries || typeof entries !== 'object') return null;
  const out = {};
  for (const k of ['analytics_storage', 'ad_storage', 'ad_user_data', 'ad_personalization']) {
    if (entries[k]) {
      out[k] = {
        default: entries[k].default,
        update: entries[k].update,
        implicit: entries[k].implicit,
      };
    }
  }
  return out;
}

async function testTimezone(browser, { tz, expectedStrict }) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.emulateTimezone(tz);
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });

  const requests = [];
  page.on('request', (req) => {
    const url = req.url();
    if (
      url.includes('googletagmanager.com/gtag/js') ||
      (url.includes('connect.facebook.net') && (url.includes('fbevents.js') || url.includes('/log/error'))) ||
      url.includes('facebook.com/tr') ||
      url.includes('google-analytics.com') ||
      url.includes('analytics.google.com/g/collect') ||
      url.includes('doubleclick.net/g/collect')
    ) {
      requests.push({ url, phase: 'before_accept' });
    }
  });

  await page.evaluateOnNewDocument(() => {
    window.__fbqCalls = [];
    document.addEventListener('DOMContentLoaded', () => {
      const q = window.fbq && window.fbq.queue;
      if (Array.isArray(q)) {
        for (const item of q) {
          window.__fbqCalls.push(Array.from(item));
        }
        const origPush = q.push.bind(q);
        q.push = function (...items) {
          for (const item of items) {
            if (item && (item[0] === 'consent' || item[0] === 'init' || item[0] === 'track')) {
              window.__fbqCalls.push(Array.from(item));
            }
          }
          return origPush(...items);
        };
      }
    });
  });

  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise((r) => setTimeout(r, 8000));

  // Wrap live window.fbq right before clicking "Accept All" so post-load grant calls are also logged
  await page.evaluate(() => {
    if (typeof window.fbq === 'function' && !window.__fbqWrappedPostLoad) {
      window.__fbqWrappedPostLoad = true;
      const origFbq = window.fbq;
      window.fbq = function (...args) {
        if (args[0] === 'consent' || args[0] === 'init' || args[0] === 'track') {
          window.__fbqCalls.push(Array.from(args));
        }
        return origFbq.apply(this, args);
      };
      Object.assign(window.fbq, origFbq);
    }
  });

  const beforeState = await page.evaluate(() => {
    const dl = Array.isArray(window.dataLayer) ? window.dataLayer : [];
    const dlConsent = dl
      .filter((item) => item && item[0] === 'consent')
      .map((item) => Array.from(item));
    const icsEntries = window.google_tag_data?.ics?.entries || null;
    const icsUsedDefault = window.google_tag_data?.ics?.usedDefault ?? null;
    return {
      resolvedTz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      strictFlag: window.__hssStrictConsentRegion,
      storedBefore: localStorage.getItem('hss_cookie_consent'),
      dlConsent,
      icsEntries,
      icsUsedDefault,
      fbqCalls: window.__fbqCalls || [],
    };
  });

  const beforeReqCount = requests.length;

  // Wait briefly if the banner is still finishing its reveal animation, then click "Accept All"
  const acceptBtnClicked = await page.evaluate(async () => {
    const deadline = Date.now() + 4000;
    while (Date.now() < deadline) {
      const target = Array.from(document.querySelectorAll('button')).find((b) =>
        /accept all/i.test(b.textContent || '')
      );
      if (target) {
        target.click();
        return true;
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    return false;
  });

  await new Promise((r) => setTimeout(r, 2000));

  const afterRequests = requests.slice(beforeReqCount).map((r) => r.url);
  const afterState = await page.evaluate(() => {
    const dl = Array.isArray(window.dataLayer) ? window.dataLayer : [];
    const dlConsent = dl
      .filter((item) => item && item[0] === 'consent')
      .map((item) => Array.from(item));
    const icsEntries = window.google_tag_data?.ics?.entries || null;
    return {
      storedAfter: localStorage.getItem('hss_cookie_consent'),
      dlConsent,
      icsEntries,
      fbqCalls: window.__fbqCalls || [],
    };
  });

  await context.close();

  const beforeUrls = requests.slice(0, beforeReqCount).map((r) => r.url);
  return {
    tz,
    expectedStrict,
    resolvedTz: beforeState.resolvedTz,
    strictFlag: beforeState.strictFlag,
    storedBefore: beforeState.storedBefore,
    reqs8s: {
      gtagJs: beforeUrls.some((u) => u.includes('googletagmanager.com/gtag/js')),
      gaCollect: beforeUrls.some((u) => u.includes('analytics.google.com/g/collect') || u.includes('google-analytics.com')),
      gaGcs: (beforeUrls.find((u) => u.includes('/g/collect'))?.match(/[?&]gcs=([^&]+)/) || [])[1] || null,
      fbeventsJs: beforeUrls.some((u) => u.includes('connect.facebook.net') && u.includes('fbevents.js')),
      fbTr: beforeUrls.some((u) => u.includes('facebook.com/tr')),
      fbBotBlocked: beforeUrls.some((u) => u.includes('connect.facebook.net') && u.includes('Bot%20traffic')),
    },
    dlConsentBefore: beforeState.dlConsent,
    icsBefore: summarizeIcs(beforeState.icsEntries),
    fbqConsentBefore: beforeState.fbqCalls.filter((c) => c[0] === 'consent'),
    acceptClicked: acceptBtnClicked,
    storedAfter: afterState.storedAfter,
    dlConsentAfter: afterState.dlConsent,
    icsAfter: summarizeIcs(afterState.icsEntries),
    fbqConsentAfter: afterState.fbqCalls.filter((c) => c[0] === 'consent'),
    fbTrAfterAccept: afterRequests.some((u) => u.includes('facebook.com/tr')),
  };
}

(async () => {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.error('dist/index.html not found! Run "npm run build" first.');
    process.exit(1);
  }

  const server = createStaticServer();
  await new Promise((resolve, reject) => {
    server.listen(PORT, '127.0.0.1', resolve);
    server.on('error', reject);
  });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify_consent_'));
  const chromePath = resolveChromePath();
  const launchOptions = {
    headless: 'new',
    userDataDir: tmpDir,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  };
  if (chromePath) launchOptions.executablePath = chromePath;

  const browser = await puppeteer.launch(launchOptions);
  const results = [];
  try {
    for (const item of TIMEZONES) {
      const res = await testTimezone(browser, item);
      results.push(res);
    }

    console.log('\n=== CONSENT REGION VERIFICATION TABLE ===');
    const summaryRows = results.map((r) => ({
      Timezone: r.tz,
      ExpectedStrict: r.expectedStrict,
      StrictFlag: r.strictFlag,
      'gtag.js': r.reqs8s.gtagJs,
      'gaCollect': r.reqs8s.gaCollect,
      'gaGcs': r.reqs8s.gaGcs,
      'fbevents.js': r.reqs8s.fbeventsJs,
      'fbTr': r.reqs8s.fbTr,
      'fbBotBlocked': r.reqs8s.fbBotBlocked,
      'fbqConsent(8s)': r.fbqConsentBefore.map((c) => c[1]).join(','),
      AcceptClicked: r.acceptClicked,
      ConsentUpdate: r.dlConsentAfter.some((c) => c[1] === 'update'),
      fbqGrant: r.fbqConsentAfter.some((c) => c[1] === 'grant'),
    }));
    console.table(summaryRows);
    console.log('\n=== DETAILED CONSENT ENTRIES ===');
    for (const r of results) {
      console.log(`\n[${r.tz}] resolved=${r.resolvedTz} strictFlag=${r.strictFlag} expectedStrict=${r.expectedStrict}`);
      console.log('  reqs8s:', JSON.stringify(r.reqs8s), 'fbTrAfterAccept:', r.fbTrAfterAccept);
      console.log('  dlConsentBefore:', JSON.stringify(r.dlConsentBefore));
      console.log('  icsBefore:', JSON.stringify(r.icsBefore));
      console.log('  fbqConsentBefore:', JSON.stringify(r.fbqConsentBefore));
      console.log('  dlConsentAfterUpdate:', JSON.stringify(r.dlConsentAfter.filter((c) => c[1] === 'update')));
      console.log('  icsAfter:', JSON.stringify(r.icsAfter));
      console.log('  fbqConsentAfter:', JSON.stringify(r.fbqConsentAfter));
    }
  } finally {
    await browser.close();
    server.close();
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (e) {}
  }
})();
