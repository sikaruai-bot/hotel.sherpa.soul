const fs = require('fs');
const f = fs.readFileSync('src/Components/HomeComponents/HomeTrekkers.jsx', 'utf8');
const lines = f.split('\n');
lines.forEach((l, i) => {
  if (l.includes('text-slate-200') || l.includes('01') || l.includes('02') || l.includes('03')) {
    console.log(i + 1, l);
  }
});
