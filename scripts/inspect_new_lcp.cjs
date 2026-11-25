const fs = require('fs');
const lh = JSON.parse(fs.readFileSync('local-lh-home-1.json', 'utf8'));

console.log('LCP Audit details:');
console.log(JSON.stringify(lh.audits['largest-contentful-paint'], null, 2));

console.log('LCP Breakdown insight:');
console.log(JSON.stringify(lh.audits['lcp-breakdown-insight'], null, 2));
