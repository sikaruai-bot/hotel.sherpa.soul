const fs = require('fs');
const c = fs.readFileSync('src/Context/CMSContext.jsx', 'utf8');
const lines = c.split('\n');
lines.forEach((l, i) => {
  if (l.includes('throw')) console.log(i + 1, l);
});
