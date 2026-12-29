const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const puppeteer = require('puppeteer');

const DEFAULT_ROUTES = ['/', '/rooms', '/book-now'];

function resolveChromePath() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const localCache = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';
  if (fs.existsSync(localCache)) {
    return localCache;
  }
  return undefined;
}

function createStaticServer(distDir) {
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
    let filePath = path.join(distDir, urlPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      const candidate = path.join(filePath, 'index.html');
      if (fs.existsSync(candidate)) filePath = candidate;
    } else if (!fs.existsSync(filePath)) {
      filePath = path.join(distDir, 'index.html');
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

async function verifyHydrationDom(browser, baseUrl, routes = DEFAULT_ROUTES) {
  const results = [];
  const failures = [];

  for (const route of routes) {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });

    await page.evaluateOnNewDocument(() => {
      window.__mutCount = 0;
      window.__h1Replaced = false;
      window.__longTasks = [];
      try {
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            window.__longTasks.push({
              start: Math.round(e.startTime),
              dur: Math.round(e.duration),
              name: e.name,
            });
          }
        }).observe({ type: 'longtask', buffered: true });
      } catch (e) {}

      document.addEventListener('DOMContentLoaded', () => {
        const root = document.getElementById('root');
        window.__initialH1 = document.querySelector('h1');
        window.__initialRootChildren = root ? Array.from(root.children) : [];
        if (!root) return;
        const mo = new MutationObserver((muts) => {
          window.__mutCount += muts.length;
          if (window.__initialH1 && !document.contains(window.__initialH1)) {
            window.__h1Replaced = true;
          }
        });
        mo.observe(root, { childList: true, subtree: true });
      });
    });

    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(r => setTimeout(r, 4500));

    const stats = await page.evaluate(() => {
      const initialCount = Array.isArray(window.__initialRootChildren) ? window.__initialRootChildren.length : 0;
      const survivedCount = Array.isArray(window.__initialRootChildren)
        ? window.__initialRootChildren.filter(el => document.contains(el)).length
        : 0;
      const h1Missing = !document.querySelector('h1');
      const h1Replaced = Boolean(window.__initialH1 && !document.contains(window.__initialH1));
      const rootReplaced = initialCount > 0 && survivedCount === 0;
      return {
        mutCount: window.__mutCount || 0,
        h1Replaced: Boolean(window.__h1Replaced || h1Replaced),
        rootReplaced,
        h1Missing,
        initialRootChildren: initialCount,
        survivedRootChildren: survivedCount,
        longTasks: window.__longTasks || [],
      };
    });

    results.push({ route, ...stats });
    console.log(
      `  [Hydration DOM] ${route}: mutCount=${stats.mutCount}, h1Replaced=${stats.h1Replaced}, rootReplaced=${stats.rootReplaced} (${stats.survivedRootChildren}/${stats.initialRootChildren} survived)`
    );

    if (stats.h1Replaced || stats.rootReplaced || stats.h1Missing) {
      failures.push(
        `${route}: hydration DOM instability (h1Replaced=${stats.h1Replaced}, rootReplaced=${stats.rootReplaced}, h1Missing=${stats.h1Missing})`
      );
    }

    await page.close();
  }

  return { results, failures };
}

async function runStandalone() {
  const distDir = path.resolve(__dirname, '..', 'dist');
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    console.error('❌ dist/index.html not found! Run "npm run build" first.');
    process.exit(1);
  }

  const port = Number(process.env.HYDRATION_CHECK_PORT || 4181);
  const server = createStaticServer(distDir);
  await new Promise((resolve, reject) => {
    server.listen(port, '127.0.0.1', resolve);
    server.on('error', reject);
  });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hydration_dom_'));
  const chromePath = resolveChromePath();
  const launchOptions = {
    headless: 'new',
    userDataDir: tmpDir,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  };
  if (chromePath) launchOptions.executablePath = chromePath;

  const browser = await puppeteer.launch(launchOptions);
  try {
    const { failures } = await verifyHydrationDom(browser, `http://127.0.0.1:${port}`, DEFAULT_ROUTES);
    if (failures.length > 0) {
      console.error('❌ Hydration DOM check failed:');
      failures.forEach(f => console.error(`   - ${f}`));
      process.exitCode = 1;
    } else {
      console.log('✓ All checked routes preserved prerendered <h1> and #root structure across hydration.');
    }
  } finally {
    await browser.close();
    server.close();
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (e) {}
  }
}

if (require.main === module) {
  runStandalone().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { DEFAULT_ROUTES, verifyHydrationDom };
