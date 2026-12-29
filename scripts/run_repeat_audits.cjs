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

async function runAudit(url, outputFile) {
  console.log(`\n⏳ Auditing ${url}...`);
  if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);

  const args = [
    lighthouseCli,
    url,
    '--only-categories=performance,accessibility,best-practices,seo',
    '--output=json',
    `--output-path=${outputFile}`,
    '--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage',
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

  if (fs.existsSync(outputFile)) {
    const report = JSON.parse(fs.readFileSync(outputFile, 'utf8'));
    const perf = Math.round(report.categories.performance.score * 100);
    const a11y = Math.round(report.categories.accessibility.score * 100);
    const bp = Math.round(report.categories['best-practices'].score * 100);
    const seo = Math.round(report.categories.seo.score * 100);
    const audits = report.audits;

    const res = {
      url,
      perf,
      a11y,
      bp,
      seo,
      lcp: audits['largest-contentful-paint']?.displayValue,
      lcpScore: Math.round(audits['largest-contentful-paint']?.score * 100),
      tbt: audits['total-blocking-time']?.displayValue,
      tbtScore: Math.round(audits['total-blocking-time']?.score * 100),
      fcp: audits['first-contentful-paint']?.displayValue,
      si: audits['speed-index']?.displayValue,
      cls: audits['cumulative-layout-shift']?.displayValue,
      robotsAudit: audits['robots-txt'] ? {
        score: audits['robots-txt'].score,
        explanation: audits['robots-txt'].explanation || null,
        details: audits['robots-txt'].details || null
      } : null
    };
    console.log(`✅ ${url} -> Perf: ${perf}, A11y: ${a11y}, BP: ${bp}, SEO: ${seo} | LCP: ${res.lcp}, TBT: ${res.tbt}, CLS: ${res.cls}`);
    return res;
  }
  return null;
}

(async () => {
  console.log('Starting in-process static server on http://127.0.0.1:' + PORT + ' ...');
  const server = createStaticServer();
  await new Promise((resolve, reject) => {
    server.listen(PORT, '127.0.0.1', resolve);
    server.on('error', reject);
  });
  console.log('Server listening on http://127.0.0.1:' + PORT);

  const homeRuns = [];
  for (let i = 1; i <= 3; i++) {
    console.log(`\n=== Homepage Run ${i} of 3 ===`);
    const r = await runAudit('http://127.0.0.1:4173/', `./local-lh-home-${i}.json`);
    if (r) homeRuns.push(r);
    await new Promise(res => setTimeout(res, 2000));
  }

  console.log('\n=== Rooms Page Run ===');
  const roomsRun = await runAudit('http://127.0.0.1:4173/rooms', './local-lh-rooms.json');

  console.log('\n=== Book-Now Page Run ===');
  const bookNowRun = await runAudit('http://127.0.0.1:4173/book-now', './local-lh-book-now.json');

  server.close();

  const summary = {
    homeRuns,
    roomsRun,
    bookNowRun,
  };

  fs.writeFileSync('./local-audit-summary.json', JSON.stringify(summary, null, 2));
  console.log('\n🎉 ALL REPEAT AUDITS COMPLETED! Summary saved to local-audit-summary.json');
})();

