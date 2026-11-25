const puppeteer = require('puppeteer-core');

const chromePath = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });

  const page = await browser.newPage();
  
  page.on('console', msg => {
    console.log(`[BROWSER ${msg.type()}]`, msg.text());
  });

  page.on('pageerror', err => {
    console.log('[PAGE ERROR]', err.message);
  });

  console.log('Navigating to http://127.0.0.1:4173/ ...');
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle2' });

  // wait 3 seconds for idle callback
  await new Promise(r => setTimeout(r, 3000));

  await browser.close();
  console.log('Done.');
})();

