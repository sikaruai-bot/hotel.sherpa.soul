const fs = require('fs');
const lh = JSON.parse(fs.readFileSync('local-lh-book-now.json', 'utf8'));

for (const [id, a] of Object.entries(lh.audits)) {
  if (lh.categories['best-practices'].auditRefs.some(ref => ref.id === id) && a.score !== null && a.score < 1) {
    console.log(`BP fail [${id}]: ${a.title} (score: ${a.score})`);
    if (a.details?.items) {
      console.log(JSON.stringify(a.details.items, null, 2));
    }
  }
}
