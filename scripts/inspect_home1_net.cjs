const fs = require('fs');
const lh = JSON.parse(fs.readFileSync('local-lh-home-1.json', 'utf8'));

const net = lh.audits['network-requests']?.details?.items || [];
console.log(`Total requests: ${net.length}`);
net.forEach(req => {
  console.log(`${req.statusCode} ${req.resourceType} (${Math.round(req.transferSize/1024)}KB): ${req.url}`);
});
