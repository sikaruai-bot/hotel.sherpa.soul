const fs = require('fs');
const c = fs.readFileSync('scripts/prerender.cjs', 'utf-8');
const match = c.match(/path:\s*['"]\/['"],[\s\S]*?content:\s*`([\s\S]*?)`/);
if (match) {
  console.log('Homepage content length:', match[1].length);
  const heroIndex = match[1].indexOf('pt-28');
  console.log('pt-28 in homepage content at index:', heroIndex);
}
