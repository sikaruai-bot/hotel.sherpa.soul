const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const match = env.match(/DATABASE_URL=(.+)/);
if (match) {
  let dbUrl = match[1].trim().replace(/^["']|["']$/g, '');
  const { neon } = require('@neondatabase/serverless');
  const sql = neon(dbUrl);
  
  async function inspect() {
    const sampleRes = await sql`SELECT id, "reservationNumber", status, "checkInDate", "checkOutDate", "guestId", "roomTypeId" FROM "Reservation" ORDER BY "createdAt" DESC LIMIT 5`;
    console.log('Sample reservations:\n', sampleRes);

    const roomTypes = await sql`SELECT id, name, code FROM "RoomType" LIMIT 5`;
    console.log('\nRoom types:\n', roomTypes);
  }
  inspect().catch(console.error);
}

