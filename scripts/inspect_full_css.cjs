const fs = require('fs');
const path = require('path');
const postcss = require('postcss');

const assetsDir = path.resolve('dist/assets');
const cssFile = fs.readdirSync(assetsDir).find(f => f.endsWith('.css'));
const fullCss = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');

console.log('Full CSS total length:', fullCss.length);

const root = postcss.parse(fullCss);
console.log('Full CSS node count:', root.nodes.length);
root.nodes.forEach(n => {
  console.log(`Node: type=${n.type}, name=${n.name || ''}, params=${n.params || ''}`);
});

