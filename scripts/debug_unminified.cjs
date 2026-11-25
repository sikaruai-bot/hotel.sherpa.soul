const { execSync } = require('child_process');
const fs = require('fs');
const puppeteer = require('puppeteer-core');

const chromePath = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';

// console.log('Building development bundle ...');
// execSync('npx.cmd vite build --mode development', {
//   stdio: 'inherit',
//   env: { ...process.env, NODE_ENV: 'development' }
// });
// execSync('node scripts/prerender.cjs', { stdio: 'inherit' });

(async () => {
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });

  const page = await browser.newPage();
  let logs = [];
  page.on('console', msg => {
    logs.push(`[BROWSER ${msg.type()}] ${msg.text()}`);
  });
  page.on('pageerror', err => {
    logs.push(`[PAGE ERROR] ${err.stack || err.message}`);
  });

  console.log('\n--- Navigating to / ---');
  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));

  fs.writeFileSync('debug_errors.txt', logs.join('\n\n'));
  console.log('Saved', logs.length, 'logs to debug_errors.txt');

  await browser.close();
  console.log('Done debug.');
})();
