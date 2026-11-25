const fs = require('fs');
const path = require('path');
const postcss = require('postcss');

const assetsDir = path.resolve('dist/assets');
const cssFile = fs.readdirSync(assetsDir).find(f => f.endsWith('.css'));
const fullCss = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');

const pr = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const matchNav = pr.match(/const NAV_HTML = `([\s\S]*?)`;/);
const NAV_HTML = matchNav ? matchNav[1] : '';

const matchRoute0 = pr.match(/const ROUTES = \[\s*\{\s*path: '\/',[\s\S]*?content: `([\s\S]*?)`\s*\},/);
const route0Content = matchRoute0 ? matchRoute0[1] : '';

[30000, 15000, 8000, 5000].forEach(len => {
  const criticalClasses = new Set();
  const classRe = /class=["']([^"']+)["']/g;
  let cm;
  const sampleHtml = NAV_HTML + route0Content.slice(0, len);
  while ((cm = classRe.exec(sampleHtml)) !== null) {
    cm[1].split(/\s+/).forEach(c => c && criticalClasses.add(c));
  }
  [
    'hidden', 'block', 'inline-block', 'flex', 'inline-flex', 'relative', 'absolute', 'fixed',
    'w-full', 'h-full', 'min-h-screen', 'transition-all', 'duration-300',
    'bottom-5', 'right-5', 'z-40', 'z-50', 'w-14', 'h-14', 'rounded-full', 'bg-green-500', 'bg-green-600', 'shadow-xl',
    'cv-auto-sm', 'cv-auto-md', 'cv-auto-lg', 'bg-contrast-orange', 'bg-contrast-dark'
  ].forEach(c => criticalClasses.add(c));

  function selectorMatches(selector) {
    const cleanSelector = selector.replace(/\\/g, '');
    for (const cls of criticalClasses) {
      const escaped = cls.replace(/([.*+?^=!:${}()|\[\]\/\\])/g, '\\$1');
      const re = new RegExp('\\.' + escaped + '(?![a-zA-Z0-9_-])');
      if (re.test(cleanSelector)) return true;
    }
    return false;
  }

  const root = postcss.parse(fullCss);
  root.nodes = root.nodes.filter(n => {
    if (n.type === 'atrule' && n.name === 'property') return false;
    if (n.type === 'atrule' && n.name === 'layer' && n.params === 'properties') return false;
    return true;
  });
  const utilitiesLayer = root.nodes.find(n => n.type === 'atrule' && n.name === 'layer' && n.params === 'utilities');
  if (utilitiesLayer) {
    utilitiesLayer.walkRules(rule => {
      if (!selectorMatches(rule.selector)) rule.remove();
    });
    utilitiesLayer.walkAtRules(atRule => {
      if (atRule.nodes && atRule.nodes.length === 0) atRule.remove();
    });
  }

  const minified = root.toString()
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*([{}:;,])\s*/g, '$1')
    .trim();
  console.log(`Slice(${len}): criticalClasses=${criticalClasses.size}, minified CSS=${minified.length} bytes`);
});

