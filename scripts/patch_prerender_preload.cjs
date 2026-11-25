const fs = require('fs');
const path = require('path');

const prPath = path.join(__dirname, '..', 'scripts', 'prerender.cjs');
let pr = fs.readFileSync(prPath, 'utf8');

pr = pr.replace(
  /if \(route\.path === '\/rooms' \|\| route\.path\.startsWith\('\/room'\)\) \{[\s\S]*?routePreload \+= `\\n    <link rel="modulepreload" crossorigin href="\/assets\/\${roomsChunk}">`;\s*\}\s*\}/,
  '// Rooms chunk modulepreload omitted to minimize initial TBT'
);

fs.writeFileSync(prPath, pr, 'utf8');
console.log('✓ prerender.cjs updated: removed roomsChunk modulepreload');
