const puppeteer = require('puppeteer-core');
const chromePath = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({ executablePath: chromePath, headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  await page.goto('https://hotelsherpasoul.com/book-now', { waitUntil: 'networkidle2' });
  await page.mouse.click(200, 200);
  await new Promise(r => setTimeout(r, 2000));
  const text = await page.evaluate(() => document.body.innerText);
  console.log('Includes $20:', text.includes('$20'));
  console.log('Includes $18:', text.includes('$18'));
  console.log('Includes $30:', text.includes('$30'));
  console.log('Includes $27:', text.includes('$27'));
  await browser.close();
})();
