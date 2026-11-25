const { execSync } = require('child_process');
const fs = require('fs');

const chromePath = 'C:\\Users\\lenovo\\.cache\\puppeteer\\chrome\\win64-154.0.8037.57\\chrome-win64\\chrome.exe';
process.env.CHROME_PATH = chromePath;

console.log('Running Lighthouse full audit on https://hotelsherpasoul.com ...');

try {
  const cmd = 'npx.cmd --yes lighthouse https://hotelsherpasoul.com --output=json --output-path=./lh_full.json --chrome-flags="--headless=new --no-sandbox --disable-dev-shm-usage"';
  execSync(cmd, { stdio: 'inherit', env: process.env });

  if (fs.existsSync('./lh_full.json')) {
    const report = JSON.parse(fs.readFileSync('./lh_full.json', 'utf8'));
    console.log('\n--- SCORES ---');
    for (const [cat, data] of Object.entries(report.categories)) {
      console.log(`${cat}: ${Math.round(data.score * 100)} (raw: ${data.score})`);
    }

    console.log('\n--- FAILING ACCESSIBILITY AUDITS ---');
    const a11y = report.categories.accessibility;
    if (a11y) {
      for (const auditRef of a11y.auditRefs) {
        const audit = report.audits[auditRef.id];
        if (audit && audit.score !== null && audit.score < 1) {
          console.log(`\n[${auditRef.id}] ${audit.title} (Score: ${audit.score})`);
          console.log(audit.description);
          if (audit.details?.items) {
            console.log('Failing Elements:', JSON.stringify(audit.details.items, null, 2));
          }
        }
      }
    }
  }
} catch (e) {
  console.error('Audit error:', e.message);
}

