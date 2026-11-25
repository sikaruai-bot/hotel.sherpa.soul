const fs = require('fs');
const path = require('path');

// 1. Revert cv-auto-lg in BookNowPage.jsx
const bp = path.join(__dirname, '..', 'src', 'Pages', 'BookNowPage.jsx');
let b = fs.readFileSync(bp, 'utf8');
b = b.replace('className="grid grid-cols-1 xl:grid-cols-5 gap-8 cv-auto-lg"', 'className="grid grid-cols-1 xl:grid-cols-5 gap-8"');
// Also remove redundant useEffect initializing MetaPixel
b = b.replace(/useEffect\(\(\) => \{\s*\/\/ Initialize Meta Pixel[\s\S]*?\}, \[\]\);\r?\n/, '');
fs.writeFileSync(bp, b, 'utf8');
console.log('BookNowPage reverted cv-auto-lg');

// 2. Revert cv-auto-lg in prerender.cjs
const pp = path.join(__dirname, '..', 'scripts', 'prerender.cjs');
let p = fs.readFileSync(pp, 'utf8');
p = p.replace('<div class="grid grid-cols-1 lg:grid-cols-3 gap-8 cv-auto-lg">', '<div class="grid grid-cols-1 lg:grid-cols-3 gap-8">');
fs.writeFileSync(pp, p, 'utf8');
console.log('prerender.cjs reverted cv-auto-lg');
