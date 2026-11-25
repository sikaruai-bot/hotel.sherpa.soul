const fs = require('fs');
const r = JSON.parse(fs.readFileSync('lighthouse-report.json', 'utf8'));

console.log('DOM Size:', JSON.stringify(r.audits['dom-size'], null, 2));
console.log('Forced Reflow:', JSON.stringify(r.audits['forced-reflow'], null, 2));
console.log('Slow CSS Selector:', JSON.stringify(r.audits['slow-css-selector'], null, 2));
console.log('Non-composited Animations:', JSON.stringify(r.audits['non-composited-animations'], null, 2));

