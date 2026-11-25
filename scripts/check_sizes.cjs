const fs = require('fs');

const h = fs.readFileSync('dist/index.html', 'utf8');
const m = h.match(/<style id="critical-css">([\s\S]*?)<\/style>/);
console.log('Critical CSS length:', m ? m[1].length : 'none');
console.log('Total HTML length:', h.length);

const scripts = [...h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)];
console.log(`Found ${scripts.length} script tags:`);
scripts.forEach((s, i) => {
  const src = s[0].match(/src="([^"]+)"/);
  console.log(`  [${i}] src: ${src ? src[1] : 'inline'}, length: ${s[1].length}`);
});

const preloads = [...h.matchAll(/<link rel="(modulepreload|preload)"[^>]*>/gi)];
console.log(`Found ${preloads.length} preload links:`);
preloads.forEach((p, i) => {
  console.log(`  [${i}] ${p[0]}`);
});

// Check length of ROUTES[0] content
const pr = fs.readFileSync('scripts/prerender.cjs', 'utf8');
const matchRoute0 = pr.match(/const ROUTES = \[\s*\{\s*path: '\/',[\s\S]*?content: `([\s\S]*?)`\s*\},/);
if (matchRoute0) {
  console.log('ROUTES[0].content length:', matchRoute0[1].length);
}
