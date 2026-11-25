const fs = require('fs');
const lh = JSON.parse(fs.readFileSync('local-lh-home-1.json', 'utf8'));

const keys = [
  'network-dependency-tree-insight',
  'cls-culprits-insight',
  'forced-reflow-insight',
  'document-latency-insight',
  'image-delivery-insight',
  'unminified-javascript',
  'unused-javascript',
  'mainthread-work-breakdown'
];

keys.forEach(k => {
  console.log(`\n=================== ${k} ===================`);
  const audit = lh.audits[k];
  if (audit) {
    console.log(audit.description);
    console.log('Details:', JSON.stringify(audit.details, null, 2));
  }
});
