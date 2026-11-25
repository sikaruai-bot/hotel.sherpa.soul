const fs = require('fs');
const f = fs.readFileSync('src/Components/HomeComponents/HomeFAQ.jsx', 'utf8');
const lines = f.split('\n');
lines.forEach((l, i) => {
  if (l.includes('bg-emerald') || l.includes('wa.me')) {
    console.log(i + 1, l);
  }
});
