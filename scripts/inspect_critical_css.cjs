const fs = require('fs');
const postcss = require('postcss');

const html = fs.readFileSync('dist/index.html', 'utf8');
const match = html.match(/<style id="critical-css">([\s\S]*?)<\/style>/);
if (!match) {
  console.log('No critical CSS found');
  process.exit(1);
}

const css = match[1];
console.log('Total critical CSS characters:', css.length);

const root = postcss.parse(css);
console.log('Total root nodes:', root.nodes.length);

let ruleCount = 0;
let atRuleCount = 0;
root.walkRules(r => { ruleCount++; });
root.walkAtRules(a => { atRuleCount++; });

console.log('Rule count:', ruleCount);
console.log('At-rule count:', atRuleCount);

// Sample of selectors
const selectors = [];
root.walkRules(r => {
  selectors.push(r.selector);
});
console.log('First 20 selectors:', selectors.slice(0, 20));
console.log('Last 20 selectors:', selectors.slice(-20));

