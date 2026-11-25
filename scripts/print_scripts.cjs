const fs = require('fs');
const h = fs.readFileSync('dist/index.html', 'utf8');

const scripts = [...h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
scripts.forEach((s, i) => {
  console.log(`\n--- SCRIPT [${i}] ---`);
  console.log('Opening tag:', s[0].slice(0, 100));
  console.log('Content preview:', s[1].slice(0, 300));
});

