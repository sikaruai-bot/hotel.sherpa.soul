const fs = require('fs');
const r = JSON.parse(fs.readFileSync('lh_full.json', 'utf8'));

const networkItems = r.audits['network-requests']?.details?.items || [];
console.log(`Found ${networkItems.length} network requests:`);
networkItems.forEach(item => {
  console.log(`${item.url} | ${item.resourceType} | ${item.transferSize}B | status: ${item.statusCode}`);
});
