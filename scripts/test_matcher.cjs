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

// 1. Way A: current regex matcher
{
  const criticalClasses = new Set();
  const classRe = /class=["']([^"']+)["']/g;
  let cm;
  const sampleHtml = NAV_HTML + route0Content.slice(0, 30000);
  while ((cm = classRe.exec(sampleHtml)) !== null) {
    cm[1].split(/\s+/).forEach(c => c && criticalClasses.add(c));
  }
  [
    'hidden', 'block', 'inline-block', 'flex', 'inline-flex', 'relative', 'absolute', 'fixed',
    'w-full', 'h-full', 'min-h-screen', 'transition-all', 'duration-300',
    'bottom-5', 'right-5', 'z-40', 'z-50', 'w-14', 'h-14', 'rounded-full', 'bg-green-500', 'bg-green-600', 'shadow-xl'
  ].forEach(c => criticalClasses.add(c));

  function selectorMatchesA(selector) {
    const cleanSelector = selector.replace(/\\/g, '');
    for (const cls of criticalClasses) {
      const escaped = cls.replace(/([.*+?^=!:${}()|\[\]\/\\])/g, '\\$1');
      const re = new RegExp('\\.' + escaped + '(?![a-zA-Z0-9_-])');
      if (re.test(cleanSelector)) return true;
    }
    return false;
  }

  const rootA = postcss.parse(fullCss);
  rootA.nodes = rootA.nodes.filter(n => {
    if (n.type === 'atrule' && n.name === 'property') return false;
    if (n.type === 'atrule' && n.name === 'layer' && n.params === 'properties') return false;
    return true;
  });
  const utilitiesLayer = rootA.nodes.find(n => n.type === 'atrule' && n.name === 'layer' && n.params === 'utilities');
  if (utilitiesLayer) {
    utilitiesLayer.walkRules(rule => {
      if (!selectorMatchesA(rule.selector)) rule.remove();
    });
    utilitiesLayer.walkAtRules(atRule => {
      if (atRule.nodes && atRule.nodes.length === 0) atRule.remove();
    });
  }
  console.log('Way A (current regex) criticalCss length:', rootA.toString().length);
}

// 2. Way B: old substring includes matcher
{
  const criticalClasses = new Set();
  const classRe = /class=["']([^"']+)["']/g;
  let cm;
  const sampleHtml = NAV_HTML + route0Content.slice(0, 30000);
  while ((cm = classRe.exec(sampleHtml)) !== null) {
    cm[1].split(/\s+/).forEach(c => c && criticalClasses.add(c));
  }
  [
    'hidden', 'block', 'inline-block', 'flex', 'inline-flex', 'relative', 'absolute', 'fixed',
    'w-full', 'h-full', 'min-h-screen', 'transition-all', 'duration-300',
    'bottom-5', 'right-5', 'z-40', 'z-50', 'w-14', 'h-14', 'rounded-full', 'bg-green-500', 'bg-green-600', 'shadow-xl'
  ].forEach(c => criticalClasses.add(c));

  function selectorMatchesB(selector) {
    const cleanSelector = selector.replace(/\\/g, '');
    for (const cls of criticalClasses) {
      if (cleanSelector.includes(cls)) return true;
    }
    return false;
  }

  const rootB = postcss.parse(fullCss);
  rootB.nodes = rootB.nodes.filter(n => {
    if (n.type === 'atrule' && n.name === 'property') return false;
    if (n.type === 'atrule' && n.name === 'layer' && n.params === 'properties') return false;
    return true;
  });
  const utilitiesLayer = rootB.nodes.find(n => n.type === 'atrule' && n.name === 'layer' && n.params === 'utilities');
  if (utilitiesLayer) {
    utilitiesLayer.walkRules(rule => {
      if (!selectorMatchesB(rule.selector)) rule.remove();
    });
    utilitiesLayer.walkAtRules(atRule => {
      if (atRule.nodes && atRule.nodes.length === 0) atRule.remove();
    });
  }
  console.log('Way B (old includes) criticalCss length:', rootB.toString().length);
}

