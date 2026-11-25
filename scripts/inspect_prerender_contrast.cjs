const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const lines = p.split('\n');
lines.forEach((l, i) => {
  if (l.includes('Self-Catering') || l.includes('Always Available') || l.includes('text-slate-200') || l.includes('bg-emerald')) {
    console.log(i + 1, l.slice(0, 100));
  }
});
