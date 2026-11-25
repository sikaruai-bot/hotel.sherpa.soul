const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const lines = p.split('\n');
lines.forEach((l, i) => {
  if (l.includes('trekkers') || l.includes('Pre-Trek Base Camp') || l.includes('01')) {
    console.log(i + 1, l.slice(0, 100));
  }
});
