const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';
process.env.CHROME_PATH = chromePath;

console.log('🚀 Running Lighthouse audit on https://hotelsherpasoul.com (Mobile)...');

try {
  const cmd = `npx.cmd --yes lighthouse https://hotelsherpasoul.com --only-categories=performance --output=json --output-path=./lighthouse-report.json --chrome-flags="--headless=new --no-sandbox --disable-dev-shm-usage"`;
  execSync(cmd, { stdio: 'inherit', env: process.env });

  if (fs.existsSync('./lighthouse-report.json')) {
    const report = JSON.parse(fs.readFileSync('./lighthouse-report.json', 'utf8'));
    const perfScore = Math.round(report.categories.performance.score * 100);
    const audits = report.audits;

    console.log('\n======================================================');
    console.log(`🏆 LIGHTHOUSE MOBILE PERFORMANCE SCORE: ${perfScore}/100`);
    console.log('======================================================');
    console.log(`- Largest Contentful Paint (LCP): ${audits['largest-contentful-paint'].displayValue} (Score: ${(audits['largest-contentful-paint'].score * 100).toFixed(0)})`);
    console.log(`- Total Blocking Time (TBT):      ${audits['total-blocking-time'].displayValue} (Score: ${(audits['total-blocking-time'].score * 100).toFixed(0)})`);
    console.log(`- First Contentful Paint (FCP):   ${audits['first-contentful-paint'].displayValue} (Score: ${(audits['first-contentful-paint'].score * 100).toFixed(0)})`);
    console.log(`- Speed Index:                    ${audits['speed-index'].displayValue} (Score: ${(audits['speed-index'].score * 100).toFixed(0)})`);
    console.log(`- Cumulative Layout Shift (CLS):  ${audits['cumulative-layout-shift'].displayValue} (Score: ${(audits['cumulative-layout-shift'].score * 100).toFixed(0)})`);
    console.log('======================================================\n');
  }
} catch (e) {
  console.error('Lighthouse run error:', e.message);
}

