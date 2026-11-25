const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = 4173;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function createServer() {
  return http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.url.startsWith('/api/')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ status: 'ok' }));
    }
    let urlPath = decodeURIComponent(req.url.split('?')[0]);
    if (urlPath === '/') urlPath = '/index.html';
    let filePath = path.join(DIST_DIR, urlPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    const ext = path.extname(filePath).toLowerCase();
    const ct = MIME[ext] || 'application/octet-stream';
    try {
      let data = fs.readFileSync(filePath);
      if (ext === '.html') {
        let str = data.toString('utf-8').replace(/<meta\s+http-equiv=["']Content-Security-Policy["']\s+content=["']upgrade-insecure-requests["']\s*\/?>/gi, '');
        data = Buffer.from(str, 'utf-8');
      }
      res.writeHead(200, { 'Content-Type': ct });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  });
}

async function run() {
  const server = createServer();
  await new Promise(r => server.listen(PORT, '127.0.0.1', r));
  console.log('Testing /book-now on port ' + PORT);

  let lighthouseCli = 'lighthouse';
  const localNpx = 'C:\\Users\\lenovo\\AppData\\Local\\npm-cache\\_npx\\0f94ee7615faf582\\node_modules\\lighthouse\\cli\\index.js';
  if (fs.existsSync(localNpx)) lighthouseCli = localNpx;

  const out = path.resolve(__dirname, '..', '.lighthouseci', 'test-booknow.json');
  if (fs.existsSync(out)) fs.unlinkSync(out);

  const os = require('os');
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'lh_direct_'));
  const args = [
    ...(lighthouseCli.endsWith('.js') ? [lighthouseCli] : []),
    `http://127.0.0.1:${PORT}/book-now`,
    '--only-categories=performance,accessibility,best-practices,seo',
    '--output=json',
    `--output-path=${out}`,
    `--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage --user-data-dir=${tmpProfile}`,
    '--quiet'
  ];
  const execCmd = lighthouseCli.endsWith('.js') ? 'node' : (process.platform === 'win32' ? 'npx.cmd' : 'npx');
  const execArgs = lighthouseCli.endsWith('.js') ? args : ['lighthouse', ...args];

  await new Promise((resolve, reject) => {
    const cp = spawn(execCmd, execArgs, { env: process.env });
    cp.on('close', code => code === 0 ? resolve() : reject(new Error('Exit ' + code)));
    cp.on('error', reject);
  });

  server.close();
  const rep = JSON.parse(fs.readFileSync(out, 'utf8'));
  console.log('--- /book-now Direct Result ---');
  console.log('Perf:', Math.round(rep.categories.performance.score * 100));
  console.log('A11y:', Math.round(rep.categories.accessibility.score * 100));
  console.log('BP:  ', Math.round(rep.categories['best-practices'].score * 100));
  console.log('SEO: ', Math.round(rep.categories.seo.score * 100));
  console.log('LCP: ', rep.audits['largest-contentful-paint']?.displayValue);
  console.log('TBT: ', rep.audits['total-blocking-time']?.displayValue);
  console.log('CLS: ', rep.audits['cumulative-layout-shift']?.displayValue);
}

run().catch(console.error);
