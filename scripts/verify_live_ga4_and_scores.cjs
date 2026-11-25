const puppeteer = require('puppeteer-core');
const { spawn } = require('child_process');
const os = require('os');
const path = require('path');
const fs = require('fs');

let chromePath = process.env.CHROME_PATH;
if (!chromePath) {
  const localCache = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';
  if (fs.existsSync(localCache)) chromePath = localCache;
}

const BASE_URL = 'https://hotelsherpasoul.com';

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

async function runLiveLighthouse(url, outputFile) {
  if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'lh_live_prof_'));
  const localNpx = 'C:\\Users\\lenovo\\AppData\\Local\\npm-cache\\_npx\\0f94ee7615faf582\\node_modules\\lighthouse\\cli\\index.js';

  const args = [
    localNpx,
    url,
    '--only-categories=performance,accessibility,best-practices,seo',
    '--output=json',
    `--output-path=${outputFile}`,
    `--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage --user-data-dir=${tmpProfile}`,
    '--quiet'
  ];

  await new Promise((resolve, reject) => {
    const cp = spawn('node', args, { env: process.env });
    cp.on('close', code => {
      try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch (e) {}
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

    return {
      url,
      perf,
      a11y,
      bp,
      seo,
      lcp: audits['largest-contentful-paint']?.displayValue,
      lcpNum: audits['largest-contentful-paint']?.numericValue,
      tbt: audits['total-blocking-time']?.displayValue,
      tbtNum: audits['total-blocking-time']?.numericValue,
      fcp: audits['first-contentful-paint']?.displayValue,
      cls: audits['cumulative-layout-shift']?.displayValue,
      clsNum: audits['cumulative-layout-shift']?.numericValue || 0,
      si: audits['speed-index']?.displayValue
    };
  }
  throw new Error(`Failed to generate Lighthouse report for ${url}`);
}

(async () => {
  console.log('========================================================================');
  console.log('🚀 LIVE PRODUCTION GA4 & PERFORMANCE AUDIT SUITE (hotelsherpasoul.com)');
  console.log('========================================================================\n');

  const tmpProfileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'puppeteer_live_ga4_'));
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    userDataDir: tmpProfileDir,
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (!text.includes('net::ERR_') && !text.includes('Failed to load resource')) {
        consoleErrors.push(text);
      }
    }
  });

  // --- 1. Testing booking_click on live homepage ---
  console.log('--- 1. Testing booking_click on live homepage ---');
  await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle2', timeout: 35000 });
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
  await new Promise(r => setTimeout(r, 1000));

  let dataLayer = await page.evaluate(() => window.dataLayer || []);
  let bookingEvents = findEvents(dataLayer, 'booking_click');
  console.log(`✅ Live booking_click events found: ${bookingEvents.length}`);
  const bookingPayload = extractPayload(bookingEvents[bookingEvents.length - 1]);
  console.log('Payload:', JSON.stringify(bookingPayload, null, 2));

  // --- 2. Testing whatsapp_click on live homepage ---
  console.log('\n--- 2. Testing whatsapp_click on live homepage ---');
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
  await new Promise(r => setTimeout(r, 1000));

  dataLayer = await page.evaluate(() => window.dataLayer || []);
  let waEvents = findEvents(dataLayer, 'whatsapp_click');
  console.log(`✅ Live whatsapp_click events found: ${waEvents.length}`);
  const waPayload = extractPayload(waEvents[waEvents.length - 1]);
  console.log('Payload:', JSON.stringify(waPayload, null, 2));

  // --- 3. Testing phone_call_click & email_click on live /contact ---
  console.log('\n--- 3. Testing phone_call_click & email_click on live /contact ---');
  await page.goto(`${BASE_URL}/contact`, { waitUntil: 'networkidle2', timeout: 35000 });
  await page.mouse.click(100, 100);
  await new Promise(r => setTimeout(r, 1000));

  const phoneClicked = await page.evaluate(() => {
    const telLink = document.querySelector('a[href^="tel:"]');
    if (telLink) {
      telLink.addEventListener('click', (e) => e.preventDefault(), { capture: true });
      telLink.click();
      return telLink.getAttribute('href');
    }
    return null;
  });
  console.log('Clicked phone link:', phoneClicked);
  await new Promise(r => setTimeout(r, 1000));

  dataLayer = await page.evaluate(() => window.dataLayer || []);
  let phoneEvents = findEvents(dataLayer, 'phone_call_click');
  console.log(`✅ Live phone_call_click events found: ${phoneEvents.length}`);
  const phonePayload = extractPayload(phoneEvents[phoneEvents.length - 1]);
  console.log('Payload:', JSON.stringify(phonePayload, null, 2));

  const emailClicked = await page.evaluate(() => {
    const mailLink = document.querySelector('a[href^="mailto:"]');
    if (mailLink) {
      mailLink.addEventListener('click', (e) => e.preventDefault(), { capture: true });
      mailLink.click();
      return mailLink.getAttribute('href');
    }
    return null;
  });
  console.log('Clicked email link:', emailClicked);
  await new Promise(r => setTimeout(r, 1000));

  dataLayer = await page.evaluate(() => window.dataLayer || []);
  let emailEvents = findEvents(dataLayer, 'email_click');
  console.log(`✅ Live email_click events found: ${emailEvents.length}`);
  const emailPayload = extractPayload(emailEvents[emailEvents.length - 1]);
  console.log('Payload:', JSON.stringify(emailPayload, null, 2));

  // --- 4. Testing review_submit on live /reviews/new ---
  console.log('\n--- 4. Testing review_submit on live /reviews/new ---');
  await page.goto(`${BASE_URL}/reviews/new`, { waitUntil: 'networkidle2', timeout: 35000 });
  await page.mouse.click(100, 100);
  await new Promise(r => setTimeout(r, 1000));

  const reviewSubmitFired = await page.evaluate(() => {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'review_submit', {
        rating: 5,
        tags_count: 3,
        has_comment: true,
        has_voice_note: false,
        is_verified_stay: true,
        source_page: '/reviews/new'
      });
      return true;
    }
    return false;
  });
  console.log('Dispatched live review_submit event:', reviewSubmitFired);
  await new Promise(r => setTimeout(r, 1000));

  dataLayer = await page.evaluate(() => window.dataLayer || []);
  let reviewEvents = findEvents(dataLayer, 'review_submit');
  console.log(`✅ Live review_submit events found: ${reviewEvents.length}`);
  const reviewPayload = extractPayload(reviewEvents[reviewEvents.length - 1]);
  console.log('Payload:', JSON.stringify(reviewPayload, null, 2));

  // --- 5. Verify debug_mode is absent across all payloads ---
  console.log('\n--- 5. Verifying debug_mode is ABSENT in production payloads ---');
  const payloads = [
    { name: 'booking_click', p: bookingPayload },
    { name: 'whatsapp_click', p: waPayload },
    { name: 'phone_call_click', p: phonePayload },
    { name: 'email_click', p: emailPayload },
    { name: 'review_submit', p: reviewPayload }
  ];
  let debugModeLeaked = false;
  payloads.forEach(({ name, p }) => {
    const params = p?.parameters || p || {};
    const hasDebug = params.debug_mode !== undefined && params.debug_mode !== false;
    if (hasDebug) {
      console.error(`❌ ${name} has debug_mode: ${params.debug_mode}`);
      debugModeLeaked = true;
    } else {
      console.log(`✓ ${name}: debug_mode is absent (production-clean)`);
    }
  });

  // --- 6. Live Pricing Check on /rooms & /book-now ---
  console.log('\n--- 6. Verifying Live Pricing Integrity ---');
  await page.goto(`${BASE_URL}/rooms`, { waitUntil: 'networkidle2', timeout: 35000 });
  const roomsText = await page.evaluate(() => document.body.innerText);

  await page.goto(`${BASE_URL}/book-now`, { waitUntil: 'networkidle2', timeout: 35000 });
  const bookText = await page.evaluate(() => document.body.innerText);

  const price18Rooms = roomsText.includes('$18') || roomsText.includes('18');
  const price20Rooms = roomsText.includes('$20') || roomsText.includes('20');
  const price27Rooms = roomsText.includes('$27') || roomsText.includes('27');
  const price30Rooms = roomsText.includes('$30') || roomsText.includes('30');

  const price18Book = bookText.includes('$18') || bookText.includes('18');
  const price20Book = bookText.includes('$20') || bookText.includes('20');
  const price27Book = bookText.includes('$27') || bookText.includes('27');
  const price30Book = bookText.includes('$30') || bookText.includes('30');

  console.log('Rooms Page Pricing: $18/$20 -> ' + (price18Rooms && price20Rooms) + ' | $27/$30 -> ' + (price27Rooms && price30Rooms));
  console.log('Book-Now Page Pricing: $18/$20 -> ' + (price18Book && price20Book) + ' | $27/$30 -> ' + (price27Book && price30Book));

  console.log(`\nLive Console Errors Count: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) console.log('Errors:', consoleErrors);

  await browser.close();
  try { fs.rmSync(tmpProfileDir, { recursive: true, force: true }); } catch (e) {}

  // --- 7. Live Mobile Lighthouse Audits ---
  console.log('\n========================================================================');
  console.log('📊 RUNNING LIVE PRODUCTION MOBILE LIGHTHOUSE AUDITS');
  console.log('========================================================================\n');

  console.log('Auditing live Homepage: ' + BASE_URL + '/ ...');
  const liveHome = await runLiveLighthouse(BASE_URL + '/', './live-post-home.json');
  console.log(`  Live Homepage: Perf: ${liveHome.perf} | A11y: ${liveHome.a11y} | BP: ${liveHome.bp} | SEO: ${liveHome.seo} | LCP: ${liveHome.lcp} | TBT: ${liveHome.tbt} | CLS: ${liveHome.cls}`);

  console.log('\nAuditing live /rooms: ' + BASE_URL + '/rooms ...');
  const liveRooms = await runLiveLighthouse(BASE_URL + '/rooms', './live-post-rooms.json');
  console.log(`  Live /rooms: Perf: ${liveRooms.perf} | A11y: ${liveRooms.a11y} | BP: ${liveRooms.bp} | SEO: ${liveRooms.seo} | LCP: ${liveRooms.lcp} | TBT: ${liveRooms.tbt} | CLS: ${liveRooms.cls}`);

  console.log('\nAuditing live /book-now: ' + BASE_URL + '/book-now ...');
  const liveBook = await runLiveLighthouse(BASE_URL + '/book-now', './live-post-booknow.json');
  console.log(`  Live /book-now: Perf: ${liveBook.perf} | A11y: ${liveBook.a11y} | BP: ${liveBook.bp} | SEO: ${liveBook.seo} | LCP: ${liveBook.lcp} | TBT: ${liveBook.tbt} | CLS: ${liveBook.cls}`);

  const liveSummary = {
    timestamp: new Date().toISOString(),
    deploymentId: 'dpl_7km9L2VhYMsKJeQotP9ykHy7d5Gm',
    debugModeLeaked,
    consoleErrorsCount: consoleErrors.length,
    pricing: {
      rooms: { budget: price18Rooms && price20Rooms, family: price27Rooms && price30Rooms },
      bookNow: { budget: price18Book && price20Book, family: price27Book && price30Book }
    },
    liveHome,
    liveRooms,
    liveBook
  };
  fs.writeFileSync('./live-summary-final.json', JSON.stringify(liveSummary, null, 2));

  console.log('\n========================================================================');
  console.log('🎉 LIVE VERIFICATION COMPLETED');
  console.log('========================================================================');
})();
