const fs = require('fs');
const lh = JSON.parse(fs.readFileSync('local-lh-home-1.json', 'utf8'));

// If raw trace is in the report or audits
for (const [k, v] of Object.entries(lh.audits)) {
  if (k.includes('trace') || k.includes('timeline')) {
    console.log('Trace audit:', k);
  }
}

// Let's check the Lantern node graph for LCP if available
// In Lighthouse, lantern simulation graph is computed by the runner.
