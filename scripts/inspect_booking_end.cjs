const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const idx = p.indexOf('function getBookingPageContent');
const endFunc = p.indexOf('const ROUTES = [', idx);
console.log(p.slice(endFunc - 500, endFunc));
