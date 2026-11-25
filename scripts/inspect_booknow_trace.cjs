const fs = require('fs');

const report = JSON.parse(fs.readFileSync('.lighthouseci/ci-booknow.json', 'utf8'));
// In Lighthouse json, are trace events or audit details available?
const audits = report.audits;
for (const [key, val] of Object.entries(audits)) {
  if (val.details && val.details.items) {
    if (key.includes('task') || key.includes('thread') || key.includes('script') || key.includes('bootup')) {
      console.log('=== ' + key + ' ===');
      console.log(JSON.stringify(val.details.items.slice(0, 5), null, 2));
    }
  }
}
