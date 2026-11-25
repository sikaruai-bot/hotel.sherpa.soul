const fs = require('fs');

const html = fs.readFileSync('dist/book-now/index.html', 'utf8');
console.log('HTML size:', html.length);
const scriptMatches = html.match(/<script[\s\S]*?<\/script>/gi) || [];
console.log('Script tags count:', scriptMatches.length);
scriptMatches.forEach(s => {
  const m = s.match(/src=["']([^"']+)["']/);
  if (m) console.log('Script src:', m[1]);
  else console.log('Inline script length:', s.length, s.slice(0, 100));
});

// Check preload links
const preloadMatches = html.match(/<link[^>]+rel=["']preload["'][^>]*>/gi) || [];
console.log('Preload links count:', preloadMatches.length);
preloadMatches.forEach(p => console.log('Preload:', p));

// Check CSS links
const cssMatches = html.match(/<link[^>]+rel=["']stylesheet["'][^>]*>/gi) || [];
console.log('CSS links count:', cssMatches.length);
cssMatches.forEach(c => console.log('CSS:', c));
