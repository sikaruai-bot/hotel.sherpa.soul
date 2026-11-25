const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const match = env.match(/DATABASE_URL=(.+)/);
if (match) {
  let dbUrl = match[1].trim().replace(/^["']|["']$/g, '');
  const { neon } = require('@neondatabase/serverless');
  const sql = neon(dbUrl);
  sql('SELECT table_name FROM information_schema.tables WHERE table_schema=\'public\'').then(rows => {
    console.log('Tables in public schema:', rows);
  }).catch(err => {
    console.error('Neon connection error:', err.message);
  });
}

