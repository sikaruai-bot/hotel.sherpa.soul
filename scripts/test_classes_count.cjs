const fs = require('fs');
const c = fs.readFileSync('scripts/prerender.cjs', 'utf-8');
const p = c.indexOf('ROUTES = [');
const match = c.match(/path:\s*['"]\/['"],[\s\S]*?content:\s*`([\s\S]*?)`/);
const fullHtml = match[1];

const criticalClasses = new Set();
const classRe = /class=["']([^"']+)["']/g;
let cm;
while ((cm = classRe.exec(fullHtml)) !== null) {
  cm[1].split(/\s+/).forEach(cls => cls && criticalClasses.add(cls));
}

console.log('Total unique classes in Homepage SSR:', criticalClasses.size);
console.log('Has pt-28:', criticalClasses.has('pt-28'));
console.log('Has space-y-5:', criticalClasses.has('space-y-5'));
console.log('Has min-h-screen:', criticalClasses.has('min-h-screen'));
