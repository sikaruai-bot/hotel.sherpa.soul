const fs = require('fs');
const r = JSON.parse(fs.readFileSync('lighthouse-report.json', 'utf8'));

console.log('=== TBT & MAIN THREAD AUDIT ===');
console.log('Total Blocking Time:', r.audits['total-blocking-time']?.displayValue);

console.log('\nMain Thread Work Breakdown:');
console.table(r.audits['mainthread-work-breakdown']?.details?.items);

console.log('\nBootup Time:');
console.table(r.audits['bootup-time']?.details?.items);

console.log('\nLong Tasks:');
console.table(r.audits['long-tasks']?.details?.items);

console.log('\nThird Party Summary:');
console.table(r.audits['third-party-summary']?.details?.items);

