const fs = require('fs');
const r = JSON.parse(fs.readFileSync('./lh_desktop.json', 'utf8'));
console.log('=== DESKTOP SCORES ===');
for (const [k, v] of Object.entries(r.categories)) {
  console.log(`${k}: ${Math.round(v.score * 100)} (raw: ${v.score})`);
}

