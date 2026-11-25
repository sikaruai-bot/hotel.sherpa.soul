const fs = require('fs');
const js = fs.readFileSync('dist/assets/index-BNqvJkN1.js', 'utf8');
console.log('index.js size:', js.length);
console.log('index.js content:\n', js);

