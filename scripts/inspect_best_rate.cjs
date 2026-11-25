const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const lines = p.split('\n');
lines.forEach((l, i) => {
  if (l.includes('Best Rate Guaranteed')) {
    console.log(i + 1, l.slice(0, 100));
  }
});
