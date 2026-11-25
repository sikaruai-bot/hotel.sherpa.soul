const fs = require('fs');

const lh = JSON.parse(fs.readFileSync('local-lh-home-1.json', 'utf8'));

console.log('--- Filmstrip ---');
const filmstrip = lh.audits['screenshot-thumbnails'];
if (filmstrip && filmstrip.details && filmstrip.details.items) {
  filmstrip.details.items.forEach(item => {
    console.log(`Timing: ${item.timing}ms`);
  });
}

console.log('\n--- Metrics ---');
console.log(JSON.stringify(lh.audits.metrics?.details?.items, null, 2));

console.log('\n--- Network Requests ---');
const net = lh.audits['network-requests'];
if (net && net.details && net.details.items) {
  net.details.items.forEach(item => {
    console.log(`${item.statusCode} ${item.resourceType} ${Math.round(item.networkRequestTime)}ms-${Math.round(item.networkEndTime)}ms (${Math.round(item.transferSize/1024)}KB): ${item.url}`);
  });
}
