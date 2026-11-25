const fs = require('fs');
['dist/index.html', 'dist/rooms/index.html', 'dist/book-now/index.html'].forEach(f => {
  if (!fs.existsSync(f)) return;
  const html = fs.readFileSync(f, 'utf8');
  const rootMatch = html.match(/<div id="root">([\s\S]*)<\/div>\s*<\/body>/i);
  if (rootMatch) {
    const rootInner = rootMatch[1].trim();
    console.log(`=== ${f} ===`);
    console.log('Contains <nav>?', rootInner.includes('<nav'));
    console.log('Contains <main>?', rootInner.includes('<main'));
    console.log('Contains <footer?', rootInner.includes('<footer'));
    console.log('Contains fixed bottom-5 right-5?', rootInner.includes('fixed bottom-5 right-5'));
    console.log('Length:', rootInner.length);
  }
});

