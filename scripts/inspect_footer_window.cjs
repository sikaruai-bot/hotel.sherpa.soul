const fs = require('fs');
const f = fs.readFileSync('src/Components/Footer.jsx', 'utf8');
const lines = f.split('\n');
lines.forEach((l, i) => {
  if (l.includes('typeof window')) console.log(i + 1, l);
});
