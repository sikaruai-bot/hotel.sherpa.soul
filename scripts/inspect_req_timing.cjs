const fs = require('fs');
const r = JSON.parse(fs.readFileSync('lighthouse-report.json', 'utf8'));

const requests = r.audits['network-requests']?.details?.items || [];
requests.sort((a, b) => a.rendererStartTime - b.rendererStartTime);
requests.forEach(req => {
  const shortUrl = req.url.length > 50 ? '...' + req.url.slice(-47) : req.url;
  console.log(`${shortUrl.padEnd(52)} | ${req.resourceType.padEnd(10)} | ${String(req.transferSize).padStart(6)}B | start: ${req.rendererStartTime.toFixed(1).padStart(6)}ms | end: ${(req.networkEndTime - req.networkRequestTime + req.rendererStartTime).toFixed(1).padStart(6)}ms`);
});
