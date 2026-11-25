const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');

['/rooms', '/book-now'].forEach(path => {
  const marker = "path: '" + path + "'";
  const idx = p.indexOf(marker);
  if (idx !== -1) {
    const cIdx = p.indexOf('content: `', idx);
    console.log('--- Content for ' + path + ' ---');
    console.log(p.slice(cIdx, cIdx + 300));
  }
});
