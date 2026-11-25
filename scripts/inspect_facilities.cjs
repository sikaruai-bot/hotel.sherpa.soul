const fs = require('fs');
const f = fs.readFileSync('src/Components/HomeComponents/HomeFacilities.jsx', 'utf8');
const lines = f.split('\n');
lines.forEach((l, i) => {
  if (l.includes('FB6C01')) console.log(i + 1, l);
});
