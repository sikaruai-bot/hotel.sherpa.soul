const fs = require('fs');
const http = require('http');
const path = require('path');
const jwt = require('jsonwebtoken');

const env = fs.readFileSync('.env.local', 'utf8');
const matchDb = env.match(/DATABASE_URL=(.+)/);
const matchSecret = env.match(/CMS_SESSION_SECRET=(.+)/);

if (!matchDb) {
  console.error('Missing DATABASE_URL');
  process.exit(1);
}

const dbUrl = matchDb[1].trim().replace(/^["']|["']$/g, '');
const sessionSecret = matchSecret ? matchSecret[1].trim().replace(/^["']|["']$/g, '') : 'default_secret';

process.env.DATABASE_URL = dbUrl;
process.env.CMS_SESSION_SECRET = sessionSecret;

const { neon } = require('@neondatabase/serverless');
const sql = neon(dbUrl);

// Dynamically import API handlers
async function runTests() {
  console.log('========================================================================');
  console.log('🧪 END-TO-END VERIFICATION: HOTEL SHERPA SOUL GUEST REVIEW SYSTEM');
  console.log('========================================================================');

  // 1. Find a real reservation in Neon DB to test verification
  const sampleRes = await sql`
    SELECT id, status, "guestId", "checkInDate" 
    FROM "Reservation" 
    WHERE status IN ('CHECKED_OUT', 'CHECKED_IN', 'CONFIRMED')
    LIMIT 1
  `;

  if (sampleRes.length === 0) {
    console.error('No reservation found in DB to test.');
    process.exit(1);
  }

  const testReservationId = sampleRes[0].id;
  console.log(`\n1. Found PMS Reservation for testing: ${testReservationId} (Status: ${sampleRes[0].status})`);

  // Clean any previous test reviews for this reservation
  await sql`DELETE FROM reviews WHERE reservation_id = ${testReservationId}`;

  // 2. Test booking verification logic
  console.log('\n2. Testing Booking Verification logic...');
  const verifyHandler = (await import('../api/reviews-verify.js')).default;
  
  let verifyResponse = {};
  const mockVerifyReq = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: { bookingReference: testReservationId }
  };
  const mockVerifyRes = {
    setHeader: () => {},
    status: (code) => ({
      json: (data) => {
        verifyResponse = { code, data };
        return mockVerifyRes;
      }
    })
  };

  await verifyHandler(mockVerifyReq, mockVerifyRes);
  console.log('   Verify result:', verifyResponse);
  if (!verifyResponse.data?.verified) {
    throw new Error('Verification failed for valid PMS reservation');
  }
  console.log('   ✓ Booking verified successfully against PMS records!');

  // 3. Test AI Polish Guardrail logic
  console.log('\n3. Testing AI Polish Guardrails (Strict Rule: No invented claims)...');
  const polishHandler = (await import('../api/reviews-polish.js')).default;

  const testInputs = [
    {
      text: 'i stayed here 3 nights in thamel . room was clean and hot water was good',
      tags: ['Clean & Spotless', 'Hot Shower 24/7']
    },
    {
      text: 'हाम्रो बसाइ धेरै राम्रो भयो, शान्त ठाउँ र दयालु शेर्पा परिवार।',
      tags: ['Quiet & Peaceful', 'Friendly Staff'],
      language: 'ne'
    }
  ];

  for (const input of testInputs) {
    let polishResponse = {};
    const mockPolishReq = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: input
    };
    const mockPolishRes = {
      setHeader: () => {},
      status: (code) => ({
        json: (data) => {
          polishResponse = { code, data };
          return mockPolishRes;
        }
      })
    };

    await polishHandler(mockPolishReq, mockPolishRes);
    console.log(`   Input: "${input.text}"`);
    console.log(`   Output Polished: "${polishResponse.data?.polished_text}"`);
    if (polishResponse.data?.english_translation) {
      console.log(`   English Translation: "${polishResponse.data.english_translation}"`);
    }
    console.log(`   Changes Made: ${polishResponse.data?.changes_made}`);
    console.log(`   Compliance Verified: ${polishResponse.data?.compliance_verified}`);
    if (!polishResponse.data?.compliance_verified) {
      throw new Error('AI Polish compliance verification failed');
    }
    console.log('   ✓ Polished cleanly without inventing any claims!\n');
  }

  // 4. Test Review Submission logic
  console.log('4. Testing Review Submission logic...');
  const submitHandler = (await import('../api/reviews-submit.js')).default;

  let submitResponse = {};
  const mockSubmitReq = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: {
      reservationId: testReservationId,
      rating: 5,
      tags: ['Clean & Spotless', 'Quiet & Peaceful', 'Hot Shower 24/7'],
      originalText: 'Quiet location in thamel, clean room and hot water was great after trekking.',
      finalText: 'Quiet location in Thamel, clean room and hot water was great after trekking.',
      aiPolished: true,
      aiAuditTrail: { changes: 'Fixed capitalization and punctuation' },
      consentConfirmed: true
    }
  };
  const mockSubmitRes = {
    setHeader: () => {},
    status: (code) => ({
      json: (data) => {
        submitResponse = { code, data };
        return mockSubmitRes;
      }
    })
  };

  await submitHandler(mockSubmitReq, mockSubmitRes);
  console.log('   Submit response:', submitResponse);
  if (!submitResponse.data?.success) {
    throw new Error('Review submission failed');
  }
  const createdReviewId = submitResponse.data.reviewId;
  console.log(`   ✓ Review created in moderation queue! (ID: ${createdReviewId}, Status: pending)`);

  // 5. Test Moderation Dashboard API (Approve action)
  console.log('\n5. Testing Moderation Dashboard API with Admin JWT...');
  const adminToken = jwt.sign({ admin: true, username: 'FrontDeskAdmin' }, sessionSecret, { expiresIn: '1h' });
  const adminHandler = (await import('../api/reviews-admin.js')).default;

  // Fetch pending reviews
  let adminGetResponse = {};
  const mockAdminGetReq = {
    method: 'GET',
    url: '/api/reviews-admin?status=pending',
    headers: {
      cookie: `CMS_SESSION=${adminToken}`
    }
  };
  const mockAdminGetRes = {
    setHeader: () => {},
    status: (code) => ({
      json: (data) => {
        adminGetResponse = { code, data };
        return mockAdminGetRes;
      }
    })
  };

  await adminHandler(mockAdminGetReq, mockAdminGetRes);
  console.log(`   Pending reviews in queue: ${adminGetResponse.data?.reviews?.length || 0}`);

  // Approve the review
  let adminPatchResponse = {};
  const mockAdminPatchReq = {
    method: 'PATCH',
    headers: {
      cookie: `CMS_SESSION=${adminToken}`,
      'content-type': 'application/json'
    },
    body: {
      reviewId: createdReviewId,
      action: 'approve'
    }
  };
  const mockAdminPatchRes = {
    setHeader: () => {},
    status: (code) => ({
      json: (data) => {
        adminPatchResponse = { code, data };
        return mockAdminPatchRes;
      }
    })
  };

  await adminHandler(mockAdminPatchReq, mockAdminPatchRes);
  console.log('   Approve response:', adminPatchResponse);
  if (!adminPatchResponse.data?.success) {
    throw new Error('Review approval failed in admin API');
  }
  console.log('   ✓ Review approved and published!');

  // 6. Test Public Reviews Feed API (GET /api/reviews)
  console.log('\n6. Testing Public Reviews Feed API (GET /api/reviews)...');
  const publicReviewsHandler = (await import('../api/reviews.js')).default;

  let publicResponse = {};
  const mockPublicReq = {
    method: 'GET',
    headers: {}
  };
  const mockPublicRes = {
    setHeader: () => {},
    status: (code) => ({
      json: (data) => {
        publicResponse = { code, data };
        return mockPublicRes;
      }
    })
  };

  await publicReviewsHandler(mockPublicReq, mockPublicRes);
  const foundReview = (publicResponse.data?.reviews || []).find(r => r.id === createdReviewId);
  console.log(`   Total reviews in public feed: ${publicResponse.data?.reviews?.length || 0}`);
  console.log(`   Newly approved review live in feed: ${Boolean(foundReview)}`);
  if (!foundReview) {
    throw new Error('Approved review did not appear in public reviews feed');
  }
  console.log('   ✓ Newly approved review successfully served in public API!');

  console.log('\n========================================================================');
  console.log('🎉 ALL END-TO-END TESTS PASSED SUCCESSFULLY!');
  console.log('========================================================================');
}

runTests().catch(err => {
  console.error('\n❌ TEST FAILED:', err);
  process.exit(1);
});
