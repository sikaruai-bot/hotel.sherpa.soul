const puppeteer = require('puppeteer');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

let chromePath = process.env.CHROME_PATH;
if (!chromePath) {
  const localCache = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';
  if (fs.existsSync(localCache)) chromePath = localCache;
}

const DIST = path.resolve(__dirname, '..', 'dist');
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  let url = req.url.split('?')[0];
  if (url.endsWith('/')) url += 'index.html';
  let filePath = path.join(DIST, url);

  if (!fs.existsSync(filePath)) {
    const dirIndex = path.join(DIST, url, 'index.html');
    if (fs.existsSync(dirIndex)) {
      filePath = dirIndex;
    } else {
      filePath = path.join(DIST, 'index.html');
    }
  }

  const ext = path.extname(filePath);
  const contentType = mimeTypes[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Error loading file');
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    }
  });
});

const PORT = 4174;

async function check() {
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const tmpProfileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'puppeteer_debug_'));
  const browser = await puppeteer.launch({
    headless: 'new',
    userDataDir: tmpProfileDir,
    executablePath: chromePath,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/contact`, { waitUntil: 'networkidle0' });

  const contactLinks = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('a')).map(a => ({
      href: a.getAttribute('href'),
      text: a.textContent.trim().slice(0, 40)
    }));
  });
  console.log('Contact page links count:', contactLinks.length);
  console.log('Tel links:', contactLinks.filter(l => l.href && l.href.startsWith('tel:')));
  console.log('Mailto links:', contactLinks.filter(l => l.href && l.href.startsWith('mailto:')));

  await page.goto(`http://127.0.0.1:${PORT}/rooms`, { waitUntil: 'networkidle0' });
  const roomButtons = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button, a')).map(b => ({
      tag: b.tagName,
      href: b.getAttribute('href'),
      text: b.textContent.trim().slice(0, 30)
    })).filter(b => b.text.toLowerCase().includes('book') || b.text.toLowerCase().includes('reserve'));
  });
  console.log('\nRooms page booking buttons:', roomButtons.slice(0, 8));

  await page.goto(`http://127.0.0.1:${PORT}/reviews/new`, { waitUntil: 'networkidle0' });
  const hasGtag = await page.evaluate(() => typeof window.gtag);
  console.log('\n/reviews/new window.gtag type:', hasGtag);

  await browser.close();
  server.close();
  fs.rmSync(tmpProfileDir, { recursive: true, force: true });
}

check().catch(console.error);
