const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const chromePath = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';
process.env.CHROME_PATH = chromePath;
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

const lighthouseCli = 'C:\\Users\\lenovo\\AppData\\Local\\npm-cache\\_npx\\0f94ee7615faf582\\node_modules\\lighthouse\\cli\\index.js';

(async () => {
  const server = createStaticServer();
  await new Promise((resolve, reject) => {
    server.listen(PORT, '127.0.0.1', resolve);
    server.on('error', reject);
  });
  console.log('Server running on 4173. Starting audit for /rooms...');

  const outputFile = './local-test-rooms.json';
  if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);

  const os = require('os');
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'lh_rooms_'));

  const args = [
    lighthouseCli,
    'http://127.0.0.1:4173/rooms',
    '--only-categories=performance,accessibility,best-practices,seo',
    '--output=json',
    `--output-path=${outputFile}`,
    `--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage --user-data-dir=${tmpProfile}`,
    '--quiet'
  ];

  await new Promise((resolve, reject) => {
    const cp = spawn('node', args, { env: process.env });
    cp.stdout.on('data', d => process.stdout.write(d));
    cp.stderr.on('data', d => process.stderr.write(d));
    cp.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(`Lighthouse exited with code ${code}`));
    });
    cp.on('error', reject);
  });

  server.close();

  if (fs.existsSync(outputFile)) {
    const report = JSON.parse(fs.readFileSync(outputFile, 'utf8'));
    const perf = Math.round(report.categories.performance.score * 100);
    const a11y = Math.round(report.categories.accessibility.score * 100);
    const bp = Math.round(report.categories['best-practices'].score * 100);
    const seo = Math.round(report.categories.seo.score * 100);
    const audits = report.audits;

    console.log('\n========================================');
    console.log(`SCORES /rooms: Perf: ${perf} | A11y: ${a11y} | BP: ${bp} | SEO: ${seo}`);
    console.log(`LCP: ${audits['largest-contentful-paint']?.displayValue} (score: ${Math.round(audits['largest-contentful-paint']?.score * 100)})`);
    console.log(`TBT: ${audits['total-blocking-time']?.displayValue} (score: ${Math.round(audits['total-blocking-time']?.score * 100)})`);
    console.log(`FCP: ${audits['first-contentful-paint']?.displayValue}`);
    console.log(`SI:  ${audits['speed-index']?.displayValue}`);
    console.log(`CLS: ${audits['cumulative-layout-shift']?.displayValue}`);
    console.log('========================================');
  }
})();

