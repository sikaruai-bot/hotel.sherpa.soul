const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const match = env.match(/DATABASE_URL=(.+)/);
if (!match) process.exit(1);

let dbUrl = match[1].trim().replace(/^["']|["']$/g, '');
const { neon } = require('@neondatabase/serverless');
const sql = neon(dbUrl);

async function testRoom() {
  const cols = await sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'Room'`;
  console.log('Room columns:', cols.map(c => c.column_name).join(', '));
  const sample = await sql`SELECT * FROM "Room" LIMIT 2`;
  console.log('Sample Room:', sample);
}

testRoom().catch(console.error);
