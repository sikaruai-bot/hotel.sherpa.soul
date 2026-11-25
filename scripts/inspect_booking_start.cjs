const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const idx = p.indexOf('function getBookingPageContent');
console.log(p.slice(idx, idx + 200));
const bodyStart = p.indexOf('return `', idx + 100);
console.log(p.slice(bodyStart, bodyStart + 300));
