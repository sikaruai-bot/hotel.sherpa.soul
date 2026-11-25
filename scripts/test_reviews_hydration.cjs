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

    if (req.url.startsWith('/api/reviews')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({
        reviews: [],
        rating: 5.0,
        averageRating: 5.0,
        userRatingCount: 4,
        directReviewsCount: 0,
        googleReviewsCount: 4
      }));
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
  const server = createStaticServer();
  await new Promise(res => server.listen(PORT, '127.0.0.1', res));
  console.log('Static server started on port ' + PORT);

  const tmpProfileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'puppeteer_rev_'));
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    userDataDir: tmpProfileDir,
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });

  const testUrls = [
    `http://127.0.0.1:${PORT}/reviews`,
    `http://127.0.0.1:${PORT}/reviews/new`
  ];

  let totalErrors = 0;

  for (const url of testUrls) {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });

    const errors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (!text.includes('Failed to load resource') && !text.includes('net::ERR_')) {
          errors.push(text);
        }
      }
    });
    page.on('pageerror', err => errors.push(err.message));

    console.log(`Navigating to ${url}...`);
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

    // Simulate mobile touch
    await page.touchscreen.tap(100, 100);
    await new Promise(r => setTimeout(r, 1000));

    console.log(`${url} -> Console Errors: ${errors.length}`);
    if (errors.length > 0) {
      console.log('Error details:', errors);
      totalErrors += errors.length;
    }
    await page.close();
  }

  await browser.close();
  server.close();

  console.log(`\n========================================`);
  console.log(`HYDRATION TEST COMPLETE! Total errors: ${totalErrors}`);
  console.log(`========================================`);

  if (totalErrors > 0) {
    process.exit(1);
  }
})();
