const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const match = env.match(/DATABASE_URL=(.+)/);
if (!match) process.exit(1);

let dbUrl = match[1].trim().replace(/^["']|["']$/g, '');
const { neon } = require('@neondatabase/serverless');
const sql = neon(dbUrl);

async function testBookingLookup() {
  console.log('Testing reservation + guest join lookup...');
  
  const sample = await sql`
    SELECT 
      r.id as reservation_id,
      r."reservationNumber",
      r."otaConfirmNum",
      r.status as stay_status,
      r."checkInDate",
      r."checkOutDate",
      r."roomTypeId",
      g.id as guest_id,
      g.name as guest_name,
      g.email as guest_email,
      g."phoneNumber" as guest_phone,
      g.nationality as guest_country,
      rt.name as room_type_name
    FROM "Reservation" r
    LEFT JOIN "Guest" g ON r."guestId" = g.id
    LEFT JOIN "RoomType" rt ON r."roomTypeId" = rt.id
    WHERE r.status IN ('CHECKED_OUT', 'CHECKED_IN', 'CONFIRMED')
    LIMIT 3
  `;
  console.log('Sample verified bookings:\n', JSON.stringify(sample, null, 2));
}

testBookingLookup().catch(console.error);

