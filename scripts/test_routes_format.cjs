const fs = require('fs');
const c = fs.readFileSync('scripts/prerender.cjs', 'utf-8');

const routeMatches = [...c.matchAll(/path:\s*['"]([^'"]+)['"][\s\S]*?content:\s*`([\s\S]*?)`/g)];
console.log('Total routes found:', routeMatches.length);
routeMatches.forEach(m => {
  const p = m[1];
  const cnt = m[2];
  const hasNav = cnt.includes('${NAV_HTML}') || cnt.includes('<nav');
  const hasFooter = cnt.includes('${FOOTER_HTML}') || cnt.includes('<footer');
  console.log(`Route ${p}: hasNav=${hasNav}, hasFooter=${hasFooter}`);
});
