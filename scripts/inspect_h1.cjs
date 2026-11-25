const fs = require('fs');
const html = fs.readFileSync('dist/index.html', 'utf8');
const h1Index = html.indexOf('<h1');
console.log('H1 context:');
console.log(html.slice(h1Index - 200, h1Index + 300));
