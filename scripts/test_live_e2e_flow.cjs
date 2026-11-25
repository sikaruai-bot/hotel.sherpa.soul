const fs = require('fs');
const https = require('https');
const jwt = require('jsonwebtoken');
const { neon } = require('@neondatabase/serverless');

const BASE_URL = 'https://hotelsherpasoul.com';

const env = fs.readFileSync('.env.local', 'utf8');
const dbLine = env.split('\n').find(l => l.startsWith('DATABASE_URL='));
const dbUrl = dbLine.replace('DATABASE_URL=', '').trim().replace(/^['"]|['"]$/g, '');
const sql = neon(dbUrl);

const secretLine = env.split('\n').find(l => l.startsWith('CMS_SESSION_SECRET='));
const sessionSecret = secretLine.replace('CMS_SESSION_SECRET=', '').trim().replace(/^['"]|['"]$/g, '');

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const req = https.request(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

(async () => {
  console.log('========================================================================');
  console.log('🧪 LIVE PRODUCTION END-TO-END TEST: REVIEW LIFECYCLE');
  console.log('========================================================================\n');

  // 1. Find verified reservation in Neon
  const [res] = await sql`
    SELECT r.id, r."reservationNumber", r.status, g.email, g.name
    FROM "Reservation" r
    JOIN "Guest" g ON r."guestId" = g.id
    WHERE r.status = 'CHECKED_OUT' AND g.email IS NOT NULL
    LIMIT 1
  `;

  const bookingRef = res.reservationNumber || res.id;
  const guestEmail = res.email;
  console.log(`1. Target Reservation: ${bookingRef} (Guest: ${res.name}, Email: ${guestEmail})`);

  // 2. Call live verify
  console.log('2. Calling live /api/reviews-verify...');
  const verifyRes = await request('POST', '/api/reviews-verify', {
    bookingReference: bookingRef,
    emailOrPhone: guestEmail
  });
  console.log(`   Status: ${verifyRes.status} | Verified: ${verifyRes.body?.verified} | Guest: ${verifyRes.body?.guestName} | Room: ${verifyRes.body?.roomType}`);

  // 3. Call live polish
  console.log('\n3. Calling live /api/reviews-polish...');
  const testInput = "peaceful room clean hot shower and kind staff in thamel";
  const polishRes = await request('POST', '/api/reviews-polish', {
    text: testInput,
    tags: ["Clean & Spotless", "Quiet & Peaceful", "Friendly Staff"]
  });
  console.log(`   Status: ${polishRes.status} | Engine: ${polishRes.body?.engine}`);
  console.log(`   Polished: "${polishRes.body?.polished_text}"`);

  // 4. Submit review on live site
  console.log('\n4. Submitting review on live /api/reviews-submit...');
  const submitRes = await request('POST', '/api/reviews-submit', {
    bookingReference: bookingRef,
    rating: 5,
    tags: ["Clean & Spotless", "Quiet & Peaceful", "Friendly Staff"],
    originalText: testInput,
    finalText: polishRes.body?.polished_text || testInput,
    polishedText: polishRes.body?.polished_text || testInput,
    aiPolished: true,
    consentConfirmed: true
  });
  console.log(`   Status: ${submitRes.status} | Review ID: ${submitRes.body?.reviewId} | Status: ${submitRes.body?.status}`);

  const reviewId = submitRes.body?.reviewId;
  if (!reviewId) {
    console.error('❌ Failed to get reviewId from submission');
    process.exit(1);
  }

  // 5. Approve review in moderation queue via /api/reviews-admin
  console.log('\n5. Approving review via live /api/reviews-admin...');
  const token = jwt.sign({ admin: true, user: 'admin' }, sessionSecret, { expiresIn: '1h' });
  const approveRes = await request('PATCH', '/api/reviews-admin', {
    action: 'approve',
    reviewId: reviewId
  }, {
    Cookie: `CMS_SESSION=${token}`
  });
  console.log(`   Status: ${approveRes.status} | Response:`, approveRes.body);

  // 6. Verify review appears in public feed
  console.log('\n6. Checking public feed /api/reviews...');
  const publicRes = await request('GET', '/api/reviews?t=' + Date.now());
  const found = (publicRes.body?.reviews || []).some(r => r.id === reviewId);
  console.log(`   Status: ${publicRes.status} | Total reviews: ${publicRes.body?.reviews?.length} | Newly approved review live in feed: ${found}`);

  // 7. Clean up test review
  console.log('\n7. Cleaning up test review from database...');
  await sql`DELETE FROM reviews WHERE id = ${reviewId}`;
  console.log('   ✓ Test review cleaned up from Neon PostgreSQL.');

  console.log('\n========================================================================');
  console.log(found ? '🎉 END-TO-END TEST PASSED ON PRODUCTION!' : '❌ REVIEW NOT FOUND IN FEED');
  console.log('========================================================================');
})();
