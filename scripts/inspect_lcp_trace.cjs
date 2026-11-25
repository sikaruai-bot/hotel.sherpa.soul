const fs = require('fs');
const lh = JSON.parse(fs.readFileSync('local-lh-home-1.json', 'utf8'));

// Find the trace data or audit details explaining why LCP candidate was updated
console.log('LCP Audit details:');
console.log(JSON.stringify(lh.audits['largest-contentful-paint'], null, 2));

console.log('LCP Breakdown insight:');
console.log(JSON.stringify(lh.audits['lcp-breakdown-insight'], null, 2));

console.log('Metrics:');
console.log(JSON.stringify(lh.audits.metrics.details.items[0], null, 2));
