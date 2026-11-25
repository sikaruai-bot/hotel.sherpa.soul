const fs = require('fs');
const r = JSON.parse(fs.readFileSync('lighthouse-report.json', 'utf8'));

console.log('=== FORCED REFLOW INSIGHT ===');
console.log(JSON.stringify(r.audits['forced-reflow-insight'], null, 2));

console.log('\n=== MAIN THREAD TASKS (first 10) ===');
const tasks = r.audits['main-thread-tasks']?.details?.items || [];
console.log(`Total tasks: ${tasks.length}`);
tasks.slice(0, 15).forEach((t, i) => {
  console.log(`[${i}] ${t.startTime.toFixed(1)}ms - ${t.duration.toFixed(1)}ms`);
});

