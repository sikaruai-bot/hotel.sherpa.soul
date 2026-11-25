const https = require('https');
https.get('https://hotelsherpasoul.com/?t=' + Date.now(), res => {
  let d = '';
  res.on('data', c => d += c);
  res.on('end', () => {
    const scripts = [...d.matchAll(/<script[^>]*src="([^"]+)"/gi)];
    console.log('Script tags with src on live site:');
    scripts.forEach(s => console.log(s[1]));
  });
});

