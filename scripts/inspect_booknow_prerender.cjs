const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const idx = p.indexOf("path: '/book-now'");
const cIdx = p.indexOf("content: `", idx);
const endIdx = p.indexOf("`,", cIdx);
console.log('Book-Now content in prerender:');
console.log(p.slice(cIdx, cIdx + 500));
console.log('--- END OF CONTENT ---');
console.log(p.slice(endIdx - 200, endIdx));
