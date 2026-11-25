const fs = require('fs');
const p = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const routes = [
  'path: \'/\'',
  'path: \'/rooms\'',
  'path: \'/book-now\''
];

routes.forEach(r => {
  const idx = p.indexOf(r);
  console.log('--- ' + r + ' ---');
  if (idx !== -1) {
    const snippet = p.slice(idx, idx + 400);
    console.log(snippet.slice(0, 300));
  }
});
