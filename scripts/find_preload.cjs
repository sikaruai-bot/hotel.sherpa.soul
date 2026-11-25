const fs = require('fs');
const content = fs.readFileSync('scripts/prerender.cjs', 'utf-8');
const lines = content.split('\n');
lines.forEach((line, i) => {
  if (line.includes('ROUTE_PRELOAD') || line.includes('preload') || line.includes('replace(')) {
    console.log((i + 1) + ': ' + line.trim().slice(0, 100));
  }
});
