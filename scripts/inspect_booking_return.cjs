const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const idx = p.indexOf('function getBookingPageContent');
const returnIdx = p.indexOf('return `', idx);
console.log(p.slice(returnIdx, returnIdx + 500));
