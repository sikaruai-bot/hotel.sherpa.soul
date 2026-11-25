const fs = require('fs');
const path = require('path');
const postcss = require('postcss');

const assetsDir = path.resolve('dist/assets');
const cssFile = fs.readdirSync(assetsDir).find(f => f.endsWith('.css'));
const fullCss = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');

const root = postcss.parse(fullCss);
root.nodes = root.nodes.filter(n => {
  if (n.type === 'atrule' && n.name === 'property') return false;
  if (n.type === 'atrule' && n.name === 'layer' && n.params === 'properties') return false;
  return true;
});

root.nodes.forEach(n => {
  const str = n.toString();
  console.log(`Node [${n.type} ${n.name || ''} ${n.params || ''}]: ${str.length} bytes`);
});

