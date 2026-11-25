const fs = require('fs');

const report = JSON.parse(fs.readFileSync('local-lh-home-3.json', 'utf8'));

console.log('=== METRIC DETAILS ===');
console.log(report.audits.metrics.details.items[0]);

console.log('\n=== LCP BREAKDOWN ===');
console.log(JSON.stringify(report.audits['lcp-breakdown-insight'], null, 2));

console.log('\n=== DIAGNOSTICS ===');
console.log(JSON.stringify(report.audits['diagnostics']?.details?.items, null, 2));

console.log('\n=== BOOTUP TIME ===');
console.log(JSON.stringify(report.audits['bootup-time']?.details?.items, null, 2));

console.log('\n=== THIRD PARTY SUMMARY ===');
console.log(JSON.stringify(report.audits['third-party-summary']?.details?.items, null, 2));
