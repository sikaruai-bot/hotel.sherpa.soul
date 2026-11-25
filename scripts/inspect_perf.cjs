const fs = require('fs');

const r = JSON.parse(fs.readFileSync('./lh_full.json', 'utf8'));
const p = r.categories.performance;
console.log('Performance score:', Math.round(p.score * 100));

const metrics = [
  'first-contentful-paint',
  'largest-contentful-paint',
  'total-blocking-time',
  'cumulative-layout-shift',
  'speed-index'
];

metrics.forEach(id => {
  const a = r.audits[id];
  console.log(`${id}: ${a.displayValue} (score: ${a.score})`);
});

console.log('\nMain Thread Work Breakdown:');
console.log(r.audits['mainthread-work-breakdown']?.details?.items);

console.log('\nBootup Time (Script Evaluation):');
console.log(r.audits['bootup-time']?.details?.items);

console.log('\nLong Tasks:');
console.log(r.audits['long-tasks']?.details?.items);

console.log('\nThird Party Summary:');
console.log(r.audits['third-party-summary']?.details?.items);

console.log('\nTop Opportunities:');
Object.values(r.audits)
  .filter(a => a.details && a.details.type === 'opportunity' && a.score < 0.9)
  .forEach(a => {
    console.log(`- ${a.title}: ${a.displayValue || ''} (${a.description ? a.description.slice(0, 80) : ''})`);
  });
