const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const idx = p.indexOf('function getBookingPageContent');
const cardsIdx = p.indexOf('const roomsCards =', idx);
const endMap = p.indexOf('}).join', cardsIdx);
console.log(p.slice(endMap, endMap + 400));
