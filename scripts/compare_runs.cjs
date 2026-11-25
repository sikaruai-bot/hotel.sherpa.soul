const fs = require('fs');

function inspectTasks(file) {
  const lh = JSON.parse(fs.readFileSync(file, 'utf8'));
  console.log(`\n=== File: ${file} ===`);
  console.log('TBT:', lh.audits['total-blocking-time']?.displayValue);
  const items = lh.audits['long-tasks']?.details?.items || [];
  console.log('Long tasks count:', items.length);
  items.forEach(t => {
    console.log(`  duration=${Math.round(t.duration)}ms, startTime=${Math.round(t.startTime)}ms, url=${t.url}`);
  });
}

inspectTasks('local-lh-home-1.json');
inspectTasks('local-lh-home-2.json');
