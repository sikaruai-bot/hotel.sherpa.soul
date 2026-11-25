const fs = require('fs');
const f = fs.readFileSync('src/Pages/BookNowPage.jsx', 'utf8');
const lines = f.split('\n');
lines.forEach((l, i) => {
  if (l.includes('typeof window') || l.includes('Date.now()')) console.log(i + 1, l);
});
