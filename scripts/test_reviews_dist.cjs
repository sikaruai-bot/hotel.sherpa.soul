const fs = require('fs');
const html = fs.readFileSync('dist/reviews/index.html', 'utf8');

console.log('Title:', html.match(/<title>(.*?)<\/title>/)?.[1]);
console.log('Has AggregateRating:', html.includes('AggregateRating'));
console.log('Has @type Review schema:', html.indexOf('"@type": "Review"') !== -1 || html.indexOf('"@type":"Review"') !== -1);
console.log('Has Verified Stay badge:', html.includes('Verified Guest Stays'));
console.log('Has Room links:', html.includes('/room/deluxe-room'));
console.log('Has 10% discount banner:', html.includes('10%'));

