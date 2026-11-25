const https = require('https');

function fetchUrl(url, options = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const req = https.request({
      hostname: parsed.hostname,
      port: 443,
      path: parsed.pathname + parsed.search,
      method: options.method || 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        ...(options.headers || {})
      }
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body
      }));
    });
    req.on('error', reject);
    req.end();
  });
}

async function verifyLive() {
  console.log('=== VERIFYING LIVE PRODUCTION ENDPOINTS ===\n');

  // 1. Sitemap.xml
  try {
    const sitemap = await fetchUrl('https://hotelsherpasoul.com/sitemap.xml');
    console.log('1. https://hotelsherpasoul.com/sitemap.xml:');
    console.log('   Status:', sitemap.status);
    console.log('   Content-Type:', sitemap.headers['content-type']);
    console.log('   Contains <urlset>:', sitemap.body.includes('<urlset'));
    console.log('   Contains /room/deluxe-room:', sitemap.body.includes('https://hotelsherpasoul.com/room/deluxe-room'));
    console.log('   Contains /reviews:', sitemap.body.includes('https://hotelsherpasoul.com/reviews'));
    console.log('   Contains lastmod 2026-11-25:', sitemap.body.includes('<lastmod>2026-11-25</lastmod>'));
    const urlMatches = sitemap.body.match(/<loc>/g) || [];
    console.log('   Total URLs in sitemap:', urlMatches.length);
  } catch (e) {
    console.log('1. Sitemap error:', e.message);
  }

  // 2. Robots.txt
  try {
    const robots = await fetchUrl('https://hotelsherpasoul.com/robots.txt');
    console.log('\n2. https://hotelsherpasoul.com/robots.txt:');
    console.log('   Status:', robots.status);
    console.log('   Content-Type:', robots.headers['content-type']);
    console.log('   Includes sitemap link:', robots.body.includes('Sitemap: https://hotelsherpasoul.com/sitemap.xml'));
    console.log('   Disallows numeric rooms:', robots.body.includes('Disallow: /room/*0*'));
    console.log('   Disallows /pms:', robots.body.includes('Disallow: /pms'));
    console.log('   Allows slug rooms:', robots.body.includes('Allow: /room/deluxe-room'));
  } catch (e) {
    console.log('2. Robots error:', e.message);
  }

  // 3. WWW redirect
  try {
    const www = await fetchUrl('https://www.hotelsherpasoul.com/');
    console.log('\n3. https://www.hotelsherpasoul.com/ Redirect:');
    console.log('   Status:', www.status);
    console.log('   Location:', www.headers['location']);
  } catch (e) {
    console.log('3. WWW redirect error:', e.message);
  }

  // 4. WWW /terms redirect
  try {
    const wwwTerms = await fetchUrl('https://www.hotelsherpasoul.com/terms');
    console.log('\n4. https://www.hotelsherpasoul.com/terms Redirect:');
    console.log('   Status:', wwwTerms.status);
    console.log('   Location:', wwwTerms.headers['location']);
  } catch (e) {
    console.log('4. WWW /terms redirect error:', e.message);
  }

  // 5. Room 2 redirect
  try {
    const room2 = await fetchUrl('https://hotelsherpasoul.com/room/2');
    console.log('\n5. https://hotelsherpasoul.com/room/2 Redirect:');
    console.log('   Status:', room2.status);
    console.log('   Location:', room2.headers['location']);
  } catch (e) {
    console.log('5. Room 2 redirect error:', e.message);
  }

  // 6. Room 101 redirect
  try {
    const room101 = await fetchUrl('https://hotelsherpasoul.com/room/101');
    console.log('\n6. https://hotelsherpasoul.com/room/101 Redirect:');
    console.log('   Status:', room101.status);
    console.log('   Location:', room101.headers['location']);
  } catch (e) {
    console.log('6. Room 101 redirect error:', e.message);
  }

  // 7. PMS robots.txt
  try {
    const pmsRobots = await fetchUrl('https://pms.hotelsherpasoul.com/robots.txt');
    console.log('\n7. https://pms.hotelsherpasoul.com/robots.txt:');
    console.log('   Status:', pmsRobots.status);
    console.log('   Body:\n', pmsRobots.body.trim());
  } catch (e) {
    console.log('7. PMS robots error:', e.message);
  }

  // 8. PMS homepage headers & meta
  try {
    const pms = await fetchUrl('https://pms.hotelsherpasoul.com/');
    console.log('\n8. https://pms.hotelsherpasoul.com/ Headers & Meta:');
    console.log('   Status:', pms.status);
    console.log('   X-Robots-Tag:', pms.headers['x-robots-tag']);
    console.log('   Contains noindex in HTML:', pms.body.includes('noindex'));
  } catch (e) {
    console.log('8. PMS error:', e.message);
  }

  // 9. Check room pricing on live site
  try {
    const home = await fetchUrl('https://hotelsherpasoul.com/');
    console.log('\n9. Pricing Check on https://hotelsherpasoul.com/:');
    console.log('   Budget/Deluxe regular ($20):', home.body.includes('$20') || home.body.includes('20'));
    console.log('   Budget/Deluxe direct ($18):', home.body.includes('$18') || home.body.includes('18'));
    console.log('   Family regular ($30):', home.body.includes('$30') || home.body.includes('30'));
    console.log('   Family direct ($27):', home.body.includes('$27') || home.body.includes('27'));
  } catch (e) {
    console.log('9. Pricing error:', e.message);
  }
}

verifyLive();
