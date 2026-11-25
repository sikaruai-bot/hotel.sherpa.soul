const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const lines = p.split('\n');
lines.forEach((l, i) => {
  if (l.includes("path: '/book-now'")) {
    console.log('Lines', i - 5, 'to', i + 35);
    console.log(lines.slice(Math.max(0, i - 5), i + 35).join('\n'));
  }
});
