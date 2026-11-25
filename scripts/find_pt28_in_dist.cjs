const fs = require('fs');
const html = fs.readFileSync('dist/index.html', 'utf8');
const p = html.indexOf('pt-28');
console.log('Index of pt-28 in dist/index.html:', p);
if (p !== -1) {
  console.log('Snippet around pt-28:', html.slice(p - 100, p + 100));
}
