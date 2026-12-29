const { execSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const puppeteer = require('puppeteer-core');

const chromePath = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = 4173;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function createStaticServer() {
  return http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-cache');

    if (req.url.startsWith('/api/cms')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ data: null, updatedAt: null }));
    }
    if (req.url.startsWith('/api/reviews')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ reviews: [], rating: 3.7, userRatingCount: 3 }));
    }
    if (req.url.startsWith('/api/')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ status: 'ok' }));
    }

    let urlPath = decodeURIComponent(req.url.split('?')[0]);
    if (urlPath === '/') urlPath = '/index.html';

    let filePath = path.join(DIST_DIR, urlPath);

    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      const candidate = path.join(filePath, 'index.html');
      if (fs.existsSync(candidate)) filePath = candidate;
    } else if (!fs.existsSync(filePath)) {
      filePath = path.join(DIST_DIR, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';

    try {
      let data = fs.readFileSync(filePath);
      if (ext === '.html') {
        let str = data.toString('utf-8');
        str = str.replace(/<meta\s+http-equiv=["']Content-Security-Policy["']\s+content=["']upgrade-insecure-requests["']\s*\/?>/gi, '');
        data = Buffer.from(str, 'utf-8');
      }
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    } catch (e) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
    }
  });
}

(async () => {
  console.log('Starting in-process static server on http://127.0.0.1:' + PORT + ' ...');
  const server = createStaticServer();
  await new Promise((resolve, reject) => {
    server.listen(PORT, '127.0.0.1', resolve);
    server.on('error', reject);
  });
  console.log('Server listening on http://127.0.0.1:' + PORT);

  const tmpProfileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'puppeteer_hydr_'));
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    userDataDir: tmpProfileDir,
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });

  const pagesToTest = ['http://127.0.0.1:4173/', 'http://127.0.0.1:4173/rooms', 'http://127.0.0.1:4173/book-now', 'http://127.0.0.1:4173/contact'];
  let totalErrors = 0;

  for (const url of pagesToTest) {
    console.log(`\n========================================`);
    console.log(`Testing hydration on ${url} (Mobile Viewport)...`);
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });

    const errors = [];
    const warnings = [];

    page.on('console', msg => {
      const txt = msg.text();
      if (msg.type() === 'error') errors.push(txt);
      if (msg.type() === 'warning') warnings.push(txt);
      if (txt.includes('Hydration') || txt.includes('hydrat') || txt.includes('Minified React error') || txt.includes('418')) {
        errors.push(txt);
      }
    });

    page.on('pageerror', err => {
      errors.push(err.message);
    });

    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    // Wait for hydration or trigger it
    await new Promise(r => setTimeout(r, 1000));

    // Simulate first tap to trigger hydration if deferred
    try {
      await page.touchscreen.tap(100, 100);
      console.log('✓ Triggered mobile touch tap');
    } catch (e) {
      // Ignore
    }

    await new Promise(r => setTimeout(r, 1500));

    // Test first interactive button click
    try {
      const button = await page.$('button[aria-label*="navigation menu"], button[aria-label*="Change language"]');
      if (button) {
        await button.click();
        console.log('✓ Successfully clicked interactive header button');
      }
    } catch (e) {
      errors.push('Interactive button click failed: ' + e.message);
    }

    await new Promise(r => setTimeout(r, 1000));

    const hydrationErrors = errors.filter(e => 
      e.includes('Hydration') || 
      e.includes('hydrat') || 
      e.includes('Minified React error #418') || 
      e.includes('418') ||
      e.includes('did not match') ||
      e.includes('server-rendered')
    );

    if (hydrationErrors.length === 0 && errors.length === 0) {
      console.log(`🎉 ${url} -> ZERO HYDRATION ERRORS! Status: 100% CLEAN!`);
    } else {
      console.log(`❌ ${url} -> ISSUES DETECTED:`);
      errors.forEach(e => console.log('  -', e));
      totalErrors += errors.length;
    }
    await page.close();
  }

  await browser.close();
  server.close();

  console.log(`\n========================================`);
  console.log(`TEST SUMMARY: Total Hydration/Console Errors: ${totalErrors}`);
  console.log(`========================================`);
  process.exit(totalErrors > 0 ? 1 : 0);
})();
