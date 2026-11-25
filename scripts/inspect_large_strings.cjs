const fs = require('fs');

const code = fs.readFileSync('dist/assets/index-gstLIb2B.js', 'utf-8');

// Find all string literals over 200 characters in the file
const strings = [...code.matchAll(/"([^"\\]{150,})"/g)].map(m => m[1]);
console.log('Total large strings:', strings.length);
strings.slice(0, 10).forEach((s, i) => {
  console.log(`[${i}] (${s.length} chars): ${s.slice(0, 120)}...`);
});
