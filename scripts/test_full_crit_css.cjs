const fs = require('fs');
const path = require('path');
const postcss = require('postcss');
const zlib = require('zlib');

const assetsDir = path.resolve('dist', 'assets');
const cssFile = fs.readdirSync(assetsDir).find(f => f.startsWith('index-') && f.endsWith('.css'));
const fullCss = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');

const c = fs.readFileSync('scripts/prerender.cjs', 'utf-8');
const match = c.match(/path:\s*['"]\/['"],[\s\S]*?content:\s*`([\s\S]*?)`/);
const fullHtml = match[1];

const criticalClasses = new Set();
const classRe = /class=["']([^"']+)["']/g;
let cm;
while ((cm = classRe.exec(fullHtml)) !== null) {
  cm[1].split(/\s+/).forEach(cls => cls && criticalClasses.add(cls));
}

const root = postcss.parse(fullCss);
root.nodes = root.nodes.filter(n => {
  if (n.type === 'atrule' && n.name === 'property') return false;
  if (n.type === 'atrule' && n.name === 'layer' && n.params === 'properties') return false;
  return true;
});

function selectorMatches(selector) {
  const cleanSelector = selector.replace(/\\/g, '');
  for (const cls of criticalClasses) {
    const escaped = cls.replace(/([.*+?^=!:${}()|\[\]\/\\])/g, '\\$1');
    const re = new RegExp('\\.' + escaped + '(?![a-zA-Z0-9_-])');
    if (re.test(cleanSelector)) return true;
  }
  return false;
}

const utilitiesLayer = root.nodes.find(n => n.type === 'atrule' && n.name === 'layer' && n.params === 'utilities');
if (utilitiesLayer) {
  utilitiesLayer.walkRules(rule => {
    if (!selectorMatches(rule.selector)) {
      rule.remove();
    }
  });
  utilitiesLayer.walkAtRules(atRule => {
    if (atRule.nodes && atRule.nodes.length === 0) {
      atRule.remove();
    }
  });
}

const minified = root.toString()
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s{2,}/g, ' ')
  .replace(/\s*([{}:;,])\s*/g, '$1')
  .trim();

console.log('Full critical CSS size:', minified.length, 'bytes');
console.log('Gzipped size:', zlib.gzipSync(minified).length, 'bytes');
console.log('Includes pt-28:', minified.includes('pt-28'));
console.log('Includes space-y-5:', minified.includes('space-y-5'));
