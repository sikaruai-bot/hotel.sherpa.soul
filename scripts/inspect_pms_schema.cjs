const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const match = env.match(/DATABASE_URL=(.+)/);
if (match) {
  let dbUrl = match[1].trim().replace(/^["']|["']$/g, '');
  const { neon } = require('@neondatabase/serverless');
  const sql = neon(dbUrl);
  
  async function inspect() {
    const resCols = await sql`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'Reservation' 
      ORDER BY ordinal_position
    `;
    console.log('Reservation columns:\n', resCols.map(c => `${c.column_name} (${c.data_type})`).join(', '));

    const guestCols = await sql`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'Guest' 
      ORDER BY ordinal_position
    `;
    console.log('\nGuest columns:\n', guestCols.map(c => `${c.column_name} (${c.data_type})`).join(', '));

    const userCols = await sql`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'User' 
      ORDER BY ordinal_position
    `;
    console.log('\nUser columns:\n', userCols.map(c => `${c.column_name} (${c.data_type})`).join(', '));

    // Sample reservation if any
    const sampleRes = await sql`SELECT id, "bookingReference", status, "checkIn", "checkOut", "guestId" FROM "Reservation" LIMIT 3`;
    console.log('\nSample reservations:', sampleRes);
  }
  inspect().catch(console.error);
}

