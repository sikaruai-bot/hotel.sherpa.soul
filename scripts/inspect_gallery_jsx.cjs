const fs = require('fs');
const f = fs.readFileSync('src/Pages/FullGallery.jsx', 'utf8');
const lines = f.split('\n');
lines.forEach((l, i) => {
  if (l.includes('jsx')) console.log(i + 1, l);
});
