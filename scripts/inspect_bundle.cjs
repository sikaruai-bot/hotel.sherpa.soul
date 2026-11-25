const fs = require('fs');
const content = fs.readFileSync('dist/assets/index-1KKdX2eS.js', 'utf8');
const lines = content.slice(0, 2000);
console.log('Index chunk start:');
console.log(lines.slice(0, 500));

// Find all import "..." or from "..."
const regex = /from\s*["']([^"']+)["']/g;
let m;
const importedFiles = [];
while ((m = regex.exec(content)) !== null) {
  importedFiles.push(m[1]);
}
console.log('Imported chunks in index:', [...new Set(importedFiles)]);
