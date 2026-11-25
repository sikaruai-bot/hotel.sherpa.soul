const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const lines = p.split('\n');
lines.forEach((l, i) => {
  if (l.includes('CMS Portal') || l.includes('/cms')) {
    console.log(i + 1, l);
  }
});
