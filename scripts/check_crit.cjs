const fs = require('fs');
const html = fs.readFileSync('dist/index.html', 'utf8');
const crit = html.match(/<style id="critical-css">([\s\S]*?)<\/style>/);
if (crit) {
  console.log('cv-auto-lg in critical-css:', crit[1].includes('cv-auto-lg'));
  console.log('cv-auto-md in critical-css:', crit[1].includes('cv-auto-md'));
  console.log('cv-auto-sm in critical-css:', crit[1].includes('cv-auto-sm'));
} else {
  console.log('critical-css style tag not found');
}
