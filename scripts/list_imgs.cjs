const fs = require('fs');
const html = fs.readFileSync('dist/index.html', 'utf8');
const regex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
let m;
while ((m = regex.exec(html)) !== null) {
  console.log(m[1]);
}
