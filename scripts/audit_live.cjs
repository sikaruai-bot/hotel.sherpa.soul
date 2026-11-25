const { spawn } = require('child_process');
const fs = require('fs');

const chromePath = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';
process.env.CHROME_PATH = chromePath;
const lighthouseCli = 'C:\\Users\\lenovo\\AppData\\Local\\npm-cache\\_npx\\0f94ee7615faf582\\node_modules\\lighthouse\\cli\\index.js';

const outputFile = './live-lh-home.json';
if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);

const args = [
  lighthouseCli,
  'https://hotelsherpasoul.com/',
  '--only-categories=performance,accessibility,best-practices,seo',
  '--output=json',
  `--output-path=${outputFile}`,
  '--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage',
  '--quiet'
];

console.log('Running mobile Lighthouse audit on live https://hotelsherpasoul.com/...');
const cp = spawn('node', args, { env: process.env });
cp.stdout.on('data', d => process.stdout.write(d));
cp.stderr.on('data', d => process.stderr.write(d));
cp.on('close', code => {
  if (fs.existsSync(outputFile)) {
    const report = JSON.parse(fs.readFileSync(outputFile, 'utf8'));
    const perf = Math.round(report.categories.performance.score * 100);
    const a11y = Math.round(report.categories.accessibility.score * 100);
    const bp = Math.round(report.categories['best-practices'].score * 100);
    const seo = Math.round(report.categories.seo.score * 100);
    const audits = report.audits;

    console.log('\n========================================');
    console.log(`LIVE SCORES: Perf: ${perf} | A11y: ${a11y} | BP: ${bp} | SEO: ${seo}`);
    console.log(`LCP: ${audits['largest-contentful-paint']?.displayValue}`);
    console.log(`TBT: ${audits['total-blocking-time']?.displayValue}`);
    console.log(`FCP: ${audits['first-contentful-paint']?.displayValue}`);
    console.log(`CLS: ${audits['cumulative-layout-shift']?.displayValue}`);
    console.log('Robots-txt valid:', audits['robots-txt']?.score === 1);
    console.log('========================================');
  }
});

