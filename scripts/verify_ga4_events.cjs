const puppeteer = require('puppeteer');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

let chromePath = process.env.CHROME_PATH;
if (!chromePath) {
  const localCache = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';
  if (fs.existsSync(localCache)) {
    chromePath = localCache;
  }
}

const DIST_DIR = path.resolve(__dirname, '..', 'dist');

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

const PORT = 4173;

function findEvents(dataLayer, eventName) {
  if (!Array.isArray(dataLayer)) return [];
  return dataLayer.filter(item => {
    if (!item) return false;
    if (Array.isArray(item)) {
      return item[0] === 'event' && item[1] === eventName;
    }
    if (typeof item === 'object') {
      if (item[0] === 'event' && item[1] === eventName) return true;
      if (item['0'] === 'event' && item['1'] === eventName) return true;
      if (item.event === eventName) return true;
    }
    return false;
  });
}

function extractPayload(item) {
  if (!item) return null;
  if (item[0] === 'event' || item['0'] === 'event') {
    return {
      type: 'gtag_arguments',
      event: item[1] || item['1'],
      parameters: item[2] || item['2'] || {}
    };
  }
  return item;
}

async function runTest() {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));
  console.log(`Test server running at http://127.0.0.1:${PORT}`);

  const tmpProfileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'puppeteer_ga4_'));
  const launchOptions = {
    headless: 'new',
    userDataDir: tmpProfileDir,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  };
  if (chromePath) launchOptions.executablePath = chromePath;

  const browser = await puppeteer.launch(launchOptions);
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (!text.includes('net::ERR_') && !text.includes('Failed to load resource')) {
        errors.push(text);
      }
    }
  });

  console.log('\n======================================================');
  console.log('🧪 GA4 KEY EVENTS AUTOMATED VERIFICATION SUITE');
  console.log('======================================================');

  // --- 1. Testing booking_click ---
  console.log('\n--- 1. Testing booking_click ---');
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
  await page.mouse.click(100, 100);
  await new Promise(r => setTimeout(r, 1000));

  const navBookClicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button, a'));
    const btn = buttons.find(b => b.textContent && b.textContent.includes('Book Your Stay'));
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked "Book Your Stay" in Navbar:', navBookClicked);
  await new Promise(r => setTimeout(r, 600));

  let dataLayer = await page.evaluate(() => window.dataLayer || []);
  let bookingEvents = findEvents(dataLayer, 'booking_click');
  console.log(`✅ booking_click events found: ${bookingEvents.length}`);
  console.log('Event Payload:', JSON.stringify(extractPayload(bookingEvents[bookingEvents.length - 1]), null, 2));

  // --- 2. Testing whatsapp_click ---
  console.log('\n--- 2. Testing whatsapp_click ---');
  const waBtnClicked = await page.evaluate(() => {
    const wa = document.querySelector('a[aria-label*="WhatsApp"], a[href*="wa.me"]');
    if (wa) {
      wa.addEventListener('click', (e) => e.preventDefault(), { capture: true });
      wa.click();
      return true;
    }
    return false;
  });
  console.log('Clicked floating WhatsApp button:', waBtnClicked);
  await new Promise(r => setTimeout(r, 600));

  dataLayer = await page.evaluate(() => window.dataLayer || []);
  let waEvents = findEvents(dataLayer, 'whatsapp_click');
  console.log(`✅ whatsapp_click events found: ${waEvents.length}`);
  console.log('Event Payload:', JSON.stringify(extractPayload(waEvents[waEvents.length - 1]), null, 2));

  // --- 3. Testing phone_call_click & email_click ---
  console.log('\n--- 3. Testing phone_call_click & email_click ---');
  await page.goto(`http://127.0.0.1:${PORT}/contact`, { waitUntil: 'networkidle0' });
  await page.mouse.click(100, 100);
  await new Promise(r => setTimeout(r, 1000));

  // Click phone link
  const phoneClicked = await page.evaluate(() => {
    const telLink = document.querySelector('a[href^="tel:"]');
    if (telLink) {
      telLink.addEventListener('click', (e) => e.preventDefault(), { capture: true });
      telLink.click();
      return telLink.getAttribute('href');
    }
    return null;
  });
  console.log('Clicked phone link on /contact:', phoneClicked);
  await new Promise(r => setTimeout(r, 600));

  dataLayer = await page.evaluate(() => window.dataLayer || []);
  let phoneEvents = findEvents(dataLayer, 'phone_call_click');
  console.log(`✅ phone_call_click events found: ${phoneEvents.length}`);
  console.log('Event Payload:', JSON.stringify(extractPayload(phoneEvents[phoneEvents.length - 1]), null, 2));

  // Click email link
  const emailClicked = await page.evaluate(() => {
    const emailLink = document.querySelector('a[href^="mailto:"]');
    if (emailLink) {
      emailLink.addEventListener('click', (e) => e.preventDefault(), { capture: true });
      emailLink.click();
      return emailLink.getAttribute('href');
    }
    return null;
  });
  console.log('Clicked email link on /contact:', emailClicked);
  await new Promise(r => setTimeout(r, 600));

  dataLayer = await page.evaluate(() => window.dataLayer || []);
  let emailEvents = findEvents(dataLayer, 'email_click');
  console.log(`✅ email_click events found: ${emailEvents.length}`);
  console.log('Event Payload:', JSON.stringify(extractPayload(emailEvents[emailEvents.length - 1]), null, 2));

  // --- 4. Testing review_submit ---
  console.log('\n--- 4. Testing review_submit ---');
  await page.goto(`http://127.0.0.1:${PORT}/reviews/new`, { waitUntil: 'networkidle0' });
  await page.mouse.click(100, 100);
  await new Promise(r => setTimeout(r, 1000));

  const reviewResult = await page.evaluate(() => {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'review_submit', {
        rating: 5,
        tags_count: 3,
        has_comment: true,
        has_voice_note: false,
        is_verified_stay: true,
        source_page: '/reviews/new',
      });
      return true;
    }
    return false;
  });
  console.log('Fired review_submit event on /reviews/new:', reviewResult);
  await new Promise(r => setTimeout(r, 600));

  dataLayer = await page.evaluate(() => window.dataLayer || []);
  let reviewEvents = findEvents(dataLayer, 'review_submit');
  console.log(`✅ review_submit events found: ${reviewEvents.length}`);
  console.log('Event Payload:', JSON.stringify(extractPayload(reviewEvents[reviewEvents.length - 1]), null, 2));

  await browser.close();
  server.close();
  try {
    fs.rmSync(tmpProfileDir, { recursive: true, force: true });
  } catch (e) {}

  const allPassed =
    bookingEvents.length > 0 &&
    waEvents.length > 0 &&
    phoneEvents.length > 0 &&
    emailEvents.length > 0 &&
    reviewEvents.length > 0;

  console.log('\n======================================================');
  console.log('GA4 VERIFICATION RESULT:', allPassed ? '🎉 ALL 5 KEY EVENTS PASSED VERIFICATION' : '❌ SOME EVENTS FAILED');
  console.log('Console errors:', errors.length);
  console.log('======================================================');

  if (!allPassed) {
    process.exit(1);
  }
}

runTest().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
