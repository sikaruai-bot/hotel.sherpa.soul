const fs = require('fs');
const lh = JSON.parse(fs.readFileSync('local-lh-home-1.json', 'utf8'));

console.log('--- ALL AUDITS WITH SCORE < 1 OR NUMERIC METRICS ---');
for (const [id, a] of Object.entries(lh.audits)) {
  if (a.score !== null && a.score < 1 && a.details) {
    console.log(`${id} (score: ${a.score}): ${a.title} -> ${a.displayValue || ''}`);
  }
}
