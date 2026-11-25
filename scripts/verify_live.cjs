const https = require('https');

https.get('https://hotelsherpasoul.com/guest-guide', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Guest Guide HTTP Status:', res.statusCode);
    console.log('Contains Save Energy policy:', data.includes('Save Energy'));
    console.log('Contains Food & Dining:', data.includes('Food & Dining'));
    console.log('Contains Useful Information:', data.includes('Useful Information'));
    console.log('Contains Shared Kitchen:', data.includes('Free Shared Kitchen for Long-Stay Guests'));
  });
}).on('error', err => console.error(err));
