const https = require('https');
https.get('https://hotelsherpasoul.com/assets/index-tP-HkGIy.js', res => {
  let d = '';
  res.on('data', c => d += c);
  res.on('end', () => console.log(d.slice(0, 1000)));
});

