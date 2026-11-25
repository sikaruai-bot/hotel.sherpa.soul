const fs = require('fs');
const r = JSON.parse(fs.readFileSync('lh_full.json', 'utf8'));

console.log('Long tasks detail:');
console.log(JSON.stringify(r.audits['long-tasks'], null, 2));

console.log('Diagnostics:');
console.log(JSON.stringify(r.audits['diagnostics'], null, 2));

