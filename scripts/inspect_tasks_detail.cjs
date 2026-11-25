const fs = require('fs');
const r = JSON.parse(fs.readFileSync('lighthouse-report.json', 'utf8'));

const tasks = r.audits['main-thread-tasks']?.details?.items || [];
tasks.forEach((t, i) => {
  if (t.duration > 50) {
    console.log(`Task [${i}]: duration=${t.duration.toFixed(1)}ms, start=${t.startTime.toFixed(1)}ms`);
    console.log(JSON.stringify(t, null, 2));
  }
});

