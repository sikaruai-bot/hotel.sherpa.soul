const fs = require('fs');

// Does local-lh-home-1.json have the trace?
// In Lighthouse CLI, you can save trace by passing --save-assets
// But let's check what's in local-lh-home-1.json audits.
const lh = JSON.parse(fs.readFileSync('local-lh-home-1.json', 'utf8'));

console.log('lcp-breakdown-insight:');
console.log(JSON.stringify(lh.audits['lcp-breakdown-insight']?.details, null, 2));
