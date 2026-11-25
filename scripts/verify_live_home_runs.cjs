const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const localNpx = 'C:\\Users\\lenovo\\AppData\\Local\\npm-cache\\_npx\\0f94ee7615faf582\\node_modules\\lighthouse\\cli\\index.js';

async function runLh(url, outputFile) {
  if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'lh_home_live_'));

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
      else reject(new Error('Exit ' + code));
    });
    cp.on('error', reject);
  });

  const rep = JSON.parse(fs.readFileSync(outputFile, 'utf8'));
  return {
    perf: Math.round(rep.categories.performance.score * 100),
    a11y: Math.round(rep.categories.accessibility.score * 100),
    bp: Math.round(rep.categories['best-practices'].score * 100),
    seo: Math.round(rep.categories.seo.score * 100),
    lcp: rep.audits['largest-contentful-paint']?.displayValue,
    tbt: rep.audits['total-blocking-time']?.displayValue,
    cls: rep.audits['cumulative-layout-shift']?.displayValue,
  };
}

(async () => {
  console.log('Auditing live Homepage (3 runs)...');
  const runs = [];
  for (let i = 1; i <= 3; i++) {
    const r = await runLh('https://hotelsherpasoul.com/', `./live-home-${i}.json`);
    runs.push(r);
    console.log(`Run ${i}: Perf: ${r.perf} | A11y: ${r.a11y} | BP: ${r.bp} | SEO: ${r.seo} | LCP: ${r.lcp} | TBT: ${r.tbt} | CLS: ${r.cls}`);
    await new Promise(res => setTimeout(res, 2000));
  }
  const sorted = [...runs].sort((a, b) => a.perf - b.perf);
  const median = sorted[1];
  console.log(`\n★ Live Homepage Median: Perf: ${median.perf} | A11y: ${median.a11y} | BP: ${median.bp} | SEO: ${median.seo} | LCP: ${median.lcp} | TBT: ${median.tbt} | CLS: ${median.cls}`);
})();
