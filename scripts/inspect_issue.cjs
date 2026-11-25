const fs = require('fs');

const html = fs.readFileSync('dist/index.html', 'utf8');
const match = html.match(/<style id="critical-css">([\s\S]*?)<\/style>/);
if (match) {
  console.log('Critical CSS bytes:', match[1].length);
  console.log('Sample of critical CSS:', match[1].slice(0, 300));
} else {
  console.log('No critical CSS found in dist/index.html!');
}

const lh = JSON.parse(fs.readFileSync('local-lh-home-1.json', 'utf8'));
console.log('Performance score:', lh.categories.performance.score);
console.log('Audit scores:');
for (const [k, v] of Object.entries(lh.audits)) {
  if (v.score !== null && v.score < 0.9 && v.details) {
    console.log(k, v.score, v.displayValue || '');
  }
}

