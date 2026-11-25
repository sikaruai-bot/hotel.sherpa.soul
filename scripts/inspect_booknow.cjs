const fs = require('fs');
const b = fs.readFileSync('src/Pages/BookNowPage.jsx', 'utf8');
const lines = b.split('\n');
lines.forEach((l, i) => {
  if (l.includes('<header') || l.includes('Home') || l.includes('Navbar') || l.includes('return (')) {
    console.log(i + 1, l.slice(0, 100));
  }
});
