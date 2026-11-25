const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const match = env.match(/DATABASE_URL=(.+)/);
if (match) {
  let dbUrl = match[1].trim().replace(/^["']|["']$/g, '');
  const { neon } = require('@neondatabase/serverless');
  const sql = neon(dbUrl);
  
  async function inspect() {
    const g = await sql`SELECT id, name, "fullName", email, "phoneNumber" FROM "Guest" WHERE id = '2eb16552-db08-4b12-9927-64b9ce532fa5'`;
    console.log('Guest:', g);
    const rooms = await sql`SELECT id, name, "roomNumber" FROM "Room" LIMIT 5`;
    console.log('Rooms:', rooms);
  }
  inspect().catch(console.error);
}

