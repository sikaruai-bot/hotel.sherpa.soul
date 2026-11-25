const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const OUTPUT_DIR = path.resolve(__dirname, '..', '.lighthouseci');
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

let lighthouseCli = 'lighthouse';
const localNpx = 'C:\\Users\\lenovo\\AppData\\Local\\npm-cache\\_npx\\0f94ee7615faf582\\node_modules\\lighthouse\\cli\\index.js';
if (fs.existsSync(localNpx)) {
  lighthouseCli = localNpx;
}

async function runSingleLighthouse(url, outputFile) {
  if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);

  const args = [
    ...(lighthouseCli.endsWith('.js') ? [lighthouseCli] : []),
    url,
    '--only-categories=performance,accessibility,best-practices,seo',
    '--output=json',
    `--output-path=${outputFile}`,
    '--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage',
    '--quiet'
  ];

  const execCmd = lighthouseCli.endsWith('.js') ? 'node' : (process.platform === 'win32' ? 'npx.cmd' : 'npx');
  const execArgs = lighthouseCli.endsWith('.js') ? args : ['lighthouse', ...args];

  await new Promise((resolve, reject) => {
    const cp = spawn(execCmd, execArgs, { env: process.env });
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

    return {
      url,
      perf,
      a11y,
      bp,
      seo,
      lcp: audits['largest-contentful-paint']?.displayValue,
      tbt: audits['total-blocking-time']?.displayValue,
      fcp: audits['first-contentful-paint']?.displayValue,
      cls: audits['cumulative-layout-shift']?.displayValue,
      si: audits['speed-index']?.displayValue,
    };
  }
  throw new Error('Report file was not generated: ' + outputFile);
}

(async () => {
  console.log('========================================================================');
  console.log('📊 LIVE PRODUCTION LIGHTHOUSE AUDIT (hotelsherpasoul.com)');
  console.log('========================================================================\n');

  // Homepage: 3 runs for median
  const homeRuns = [];
  for (let i = 1; i <= 3; i++) {
    console.log(`Auditing Homepage https://hotelsherpasoul.com/ (run ${i}/3)...`);
    const r = await runSingleLighthouse('https://hotelsherpasoul.com/', path.join(OUTPUT_DIR, `live-home-${i}.json`));
    homeRuns.push(r);
    console.log(`  Run ${i}: Perf: ${r.perf} | A11y: ${r.a11y} | BP: ${r.bp} | SEO: ${r.seo} | LCP: ${r.lcp} | TBT: ${r.tbt} | CLS: ${r.cls}`);
    await new Promise(res => setTimeout(res, 3000));
  }

  const sortedHome = [...homeRuns].sort((a, b) => a.perf - b.perf);
  const homeMedian = sortedHome[1];
  console.log(`\n★ Homepage Median Score -> Perf: ${homeMedian.perf} | A11y: ${homeMedian.a11y} | BP: ${homeMedian.bp} | SEO: ${homeMedian.seo} | LCP: ${homeMedian.lcp} | TBT: ${homeMedian.tbt} | CLS: ${homeMedian.cls}`);

  const otherRoutes = [
    { name: '/rooms', url: 'https://hotelsherpasoul.com/rooms', file: 'live-rooms.json' },
    { name: '/book-now', url: 'https://hotelsherpasoul.com/book-now', file: 'live-booknow.json' },
    { name: '/reviews', url: 'https://hotelsherpasoul.com/reviews', file: 'live-reviews.json' },
    { name: '/reviews/new', url: 'https://hotelsherpasoul.com/reviews/new', file: 'live-reviews-new.json' },
  ];

  const results = [
    { route: '/', ...homeMedian }
  ];

  for (const item of otherRoutes) {
    console.log(`\nAuditing ${item.name} (${item.url})...`);
    const r = await runSingleLighthouse(item.url, path.join(OUTPUT_DIR, item.file));
    console.log(`  ${item.name}: Perf: ${r.perf} | A11y: ${r.a11y} | BP: ${r.bp} | SEO: ${r.seo} | LCP: ${r.lcp} | TBT: ${r.tbt} | CLS: ${r.cls}`);
    results.push({ route: item.name, ...r });
    await new Promise(res => setTimeout(res, 3000));
  }

  console.log('\n========================================================================');
  console.log('📋 FINAL LIVE LIGHTHOUSE RESULTS SUMMARY');
  console.log('========================================================================');
  console.table(results.map(r => ({
    Route: r.route,
    Performance: r.perf,
    Accessibility: r.a11y,
    'Best Practices': r.bp,
    SEO: r.seo,
    LCP: r.lcp,
    TBT: r.tbt,
    CLS: r.cls
  })));

  fs.writeFileSync(path.join(OUTPUT_DIR, 'live-audit-summary.json'), JSON.stringify(results, null, 2));
})();

