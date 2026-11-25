const https = require('https');
https.get('https://hotelsherpasoul.com/assets/index-0l4SOQn9.js', res => {
  let d = '';
  res.on('data', c => d += c);
  res.on('end', () => {
    console.log('Live index.js length:', d.length);
    console.log(d.slice(0, 1000));
  });
});

