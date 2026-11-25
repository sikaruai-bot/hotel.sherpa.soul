const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const match = env.match(/DATABASE_URL=(.+)/);
if (!match) {
  console.error('No DATABASE_URL in .env.local');
  process.exit(1);
}

let dbUrl = match[1].trim().replace(/^["']|["']$/g, '');
const { neon } = require('@neondatabase/serverless');
const sql = neon(dbUrl);

async function runMigration() {
  console.log('Running migration: creating reviews table...');
  
  await sql`
    CREATE TABLE IF NOT EXISTS reviews (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      reservation_id TEXT,
      guest_id TEXT,
      guest_name TEXT NOT NULL,
      display_name TEXT NOT NULL,
      country TEXT,
      room_type TEXT,
      stay_month TEXT,
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      tags JSONB NOT NULL DEFAULT '[]'::jsonb,
      original_text TEXT,
      original_language TEXT DEFAULT 'en',
      polished_text TEXT,
      english_translation TEXT,
      final_text TEXT NOT NULL,
      ai_polished BOOLEAN NOT NULL DEFAULT false,
      ai_audit_trail JSONB,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'flagged')),
      rejection_reason TEXT,
      is_verified_stay BOOLEAN NOT NULL DEFAULT false,
      moderated_by TEXT,
      moderated_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_reviews_reservation_id ON reviews(reservation_id)`;

  console.log('✓ reviews table and indexes created successfully!');

  // Check columns
  const cols = await sql`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'reviews'
  `;
  console.log('Columns in reviews table:', cols.map(c => c.column_name).join(', '));
}

runMigration().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});

