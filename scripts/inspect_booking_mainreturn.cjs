const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const idx = p.indexOf('function getBookingPageContent');
const cardsIdx = p.indexOf('const roomsCards =', idx);
const mainReturn = p.indexOf('return `', cardsIdx + 50);
console.log(p.slice(mainReturn, mainReturn + 400));
