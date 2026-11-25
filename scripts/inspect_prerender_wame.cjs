const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const idx = p.indexOf('wa.me');
console.log('wa.me found at:', idx);
if (idx !== -1) {
  console.log(p.slice(idx - 50, idx + 250));
}
