const fs = require('fs');
const r = JSON.parse(fs.readFileSync('lighthouse-report.json', 'utf8'));

// Check what audits have details
console.log('Keys in r.audits:');
Object.keys(r.audits).forEach(k => {
  if (k.includes('layout') || k.includes('style') || k.includes('css') || k.includes('reflow') || k.includes('paint') || k.includes('task')) {
    console.log(k);
  }
});

