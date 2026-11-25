const fs = require('fs');

const sampleHtml = fs.readFileSync('dist/index.html', 'utf8');
const criticalClasses = new Set();
const classRe = /class=["']([^"']+)["']/g;
let cm;
while ((cm = classRe.exec(sampleHtml.slice(0, 15000))) !== null) {
  cm[1].split(/\s+/).forEach(c => c && criticalClasses.add(c));
}

console.log('criticalClasses has pt-28:', criticalClasses.has('pt-28'));
console.log('criticalClasses has space-y-5:', criticalClasses.has('space-y-5'));

function selectorMatches(selector) {
  const cleanSelector = selector.replace(/\\/g, '');
  for (const cls of criticalClasses) {
    const escaped = cls.replace(/([.*+?^=!:${}()|\[\]\/\\])/g, '\\$1');
    const re = new RegExp('\\.' + escaped + '(?![a-zA-Z0-9_-])');
    if (re.test(cleanSelector)) return true;
  }
  return false;
}

console.log('matches .pt-28:', selectorMatches('.pt-28'));
console.log('matches :where(.space-y-5>:not(:last-child)):', selectorMatches(':where(.space-y-5>:not(:last-child))'));
