const https = require('https');

https.get('https://hotelsherpasoul.com/', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const cards = data.match(/<article[\s\S]*?<\/article>/g) || [];
    console.log(`Found ${cards.length} room cards in homepage raw HTML:\n`);
    cards.forEach((card, idx) => {
      const titleMatch = card.match(/<h3[^>]*>(.*?)<\/h3>/);
      const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : 'Unknown';
      const usdMatch = card.match(/\$\d+\s*USD/g);
      const nprMatch = card.match(/~NPR\s*[0-9,]+/g);
      console.log(`Card #${idx + 1}: ${title}`);
      console.log(`  USD Price: ${usdMatch ? usdMatch.join(', ') : 'None'}`);
      console.log(`  NPR Equiv: ${nprMatch ? nprMatch.join(', ') : 'None'}`);
      console.log('----------------------------------------------------');
    });
  });
}).on('error', console.error);

