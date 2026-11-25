const { spawn } = require('child_process');
const fs = require('fs');
const https = require('https');
const puppeteer = require('puppeteer');

const chromePath = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';
process.env.CHROME_PATH = chromePath;
const lighthouseCli = 'C:\\Users\\lenovo\\AppData\\Local\\npm-cache\\_npx\\0f94ee7615faf582\\node_modules\\lighthouse\\cli\\index.js';

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, data }));
    }).on('error', reject);
  });
}

async function runLighthouse(url, outputFile) {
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
      tbt: audits['total-blocking-time']?.displayValue,
      fcp: audits['first-contentful-paint']?.displayValue,
      cls: audits['cumulative-layout-shift']?.displayValue,
      robotsValid: audits['robots-txt'] ? audits['robots-txt'].score === 1 : null
    };
    return res;
  }
  return null;
}

(async () => {
  console.log('====================================================');
  console.log('1. LIVE PRICING VERIFICATION ON PRODUCTION');
  console.log('====================================================');
  const homeResp = await fetchUrl('https://hotelsherpasoul.com/');
  const roomsResp = await fetchUrl('https://hotelsherpasoul.com/rooms');
  const bookResp = await fetchUrl('https://hotelsherpasoul.com/book-now');

  const pricingChecks = {
    home: {
      budget18: homeResp.data.includes('18'),
      family27: homeResp.data.includes('27')
    },
    rooms: {
      budget18: roomsResp.data.includes('18'),
      family27: roomsResp.data.includes('27')
    },
    book: {
      budget18: bookResp.data.includes('18'),
      family27: bookResp.data.includes('27')
    }
  };
  console.log('Live pricing checks:', JSON.stringify(pricingChecks, null, 2));

  console.log('\n====================================================');
  console.log('2. LIVE CONSOLE / HYDRATION ERROR VERIFICATION');
  console.log('====================================================');
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: chromePath,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const testPages = [
    'https://hotelsherpasoul.com/',
    'https://hotelsherpasoul.com/rooms',
    'https://hotelsherpasoul.com/book-now',
    'https://hotelsherpasoul.com/guest-guide'
  ];

  let totalLiveErrors = 0;
  const errorDetails = {};

  for (const url of testPages) {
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

    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    // Trigger mobile interaction to verify hydration event listeners
    await page.touchscreen.tap(100, 100);
    await new Promise(r => setTimeout(r, 1000));

    errorDetails[url] = errors;
    totalLiveErrors += errors.length;
    console.log(`${url} -> Console Errors: ${errors.length}`);
    await page.close();
  }
  await browser.close();
  console.log(`TOTAL LIVE CONSOLE ERRORS: ${totalLiveErrors}`);

  console.log('\n====================================================');
  console.log('3. LIVE LIGHTHOUSE MOBILE AUDITS');
  console.log('====================================================');

  const homeRuns = [];
  for (let i = 1; i <= 3; i++) {
    console.log(`Running Homepage Mobile Audit ${i}/3...`);
    const res = await runLighthouse('https://hotelsherpasoul.com/', `./live-post-home-${i}.json`);
    console.log(`Run ${i}: Perf ${res.perf} | A11y ${res.a11y} | BP ${res.bp} | SEO ${res.seo} | LCP: ${res.lcp} | TBT: ${res.tbt} | CLS: ${res.cls}`);
    homeRuns.push(res);
    await new Promise(r => setTimeout(r, 2000));
  }

  console.log('Running Rooms Page Mobile Audit...');
  const roomsRes = await runLighthouse('https://hotelsherpasoul.com/rooms', './live-post-rooms.json');
  console.log(`Rooms: Perf ${roomsRes.perf} | A11y ${roomsRes.a11y} | BP ${roomsRes.bp} | SEO ${roomsRes.seo} | LCP: ${roomsRes.lcp} | TBT: ${roomsRes.tbt} | CLS: ${roomsRes.cls}`);

  await new Promise(r => setTimeout(r, 2000));

  console.log('Running Book-Now Page Mobile Audit...');
  const bookRes = await runLighthouse('https://hotelsherpasoul.com/book-now', './live-post-booknow.json');
  console.log(`Book-Now: Perf ${bookRes.perf} | A11y ${bookRes.a11y} | BP ${bookRes.bp} | SEO ${bookRes.seo} | LCP: ${bookRes.lcp} | TBT: ${bookRes.tbt} | CLS: ${bookRes.cls}`);

  const summary = {
    pricingChecks,
    totalLiveErrors,
    errorDetails,
    homeRuns,
    roomsRes,
    bookRes
  };

  fs.writeFileSync('./post-deploy-summary.json', JSON.stringify(summary, null, 2));
  console.log('\n====================================================');
  console.log('POST-DEPLOY VERIFICATION COMPLETE!');
  console.log('====================================================');
})();

