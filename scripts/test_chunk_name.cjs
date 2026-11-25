const fs = require('fs');
const path = require('path');
const assetsDir = path.resolve('dist', 'assets');
const bookNowChunk = fs.readdirSync(assetsDir).find(f => f.startsWith('BookNowPage-') && f.endsWith('.js'));
console.log('BookNowChunk:', bookNowChunk);
