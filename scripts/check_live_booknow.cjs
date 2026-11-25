const https = require('https');

https.get('https://hotelsherpasoul.com/book-now', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Live book-now status:', res.statusCode);
    console.log('Has <nav> in live HTML?', data.includes('<nav'));
    console.log('Has <footer> in live HTML?', data.includes('<footer'));
  });
}).on('error', err => console.error(err));
