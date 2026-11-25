const fs = require('fs');
const lh = JSON.parse(fs.readFileSync('local-lh-home-2.json', 'utf8'));

console.log('Main thread work breakdown (home-2):');
console.log(JSON.stringify(lh.audits['mainthread-work-breakdown']?.details?.items, null, 2));

console.log('Bootup time by script:');
console.log(JSON.stringify(lh.audits['bootup-time']?.details?.items, null, 2));
