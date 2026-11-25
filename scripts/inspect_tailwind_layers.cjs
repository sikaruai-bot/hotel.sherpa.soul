const fs = require('fs');
const path = require('path');
const postcss = require('postcss');

const assetsDir = path.resolve('dist', 'assets');
const cssFile = fs.readdirSync(assetsDir).find(f => f.startsWith('index-') && f.endsWith('.css'));
const fullCss = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');

const root = postcss.parse(fullCss);
console.log('Total root nodes:', root.nodes.length);
root.nodes.forEach(n => {
  if (n.type === 'atrule') {
    console.log(`AtRule: @${n.name} ${n.params} (children: ${n.nodes?.length})`);
  } else if (n.type === 'rule') {
    console.log(`Rule: ${n.selector.slice(0, 50)}`);
  }
});

// Let's find where pt-28 and space-y-5 are in root!
let ptFound = false;
root.walkRules(rule => {
  if (rule.selector.includes('pt-28') || rule.selector.includes('space-y-5')) {
    console.log('Found rule:', rule.selector, 'parent type:', rule.parent.type, rule.parent.name, rule.parent.params);
    ptFound = true;
  }
});
if (!ptFound) console.log('pt-28 not found anywhere in fullCss!');
