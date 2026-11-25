const fs = require('fs');
const c = fs.readFileSync('scripts/prerender.cjs', 'utf-8');
const p = c.indexOf('ROUTES = [');
const slice = c.slice(p, p + 2000);
console.log(slice);
