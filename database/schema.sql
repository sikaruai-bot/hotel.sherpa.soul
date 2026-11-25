-- Hotel Sherpa Soul CMS Database Schema (Neon Serverless PostgreSQL)

CREATE TABLE IF NOT EXISTS cms (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE cms ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE cms ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE TABLE IF NOT EXISTS blob_uploads (
  upload_id UUID PRIMARY KEY,
  pathname TEXT NOT NULL,
  blob_url TEXT,
  content_type TEXT,
  size_bytes INTEGER,
  status TEXT,
  error_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  referenced_at TIMESTAMPTZ
);

ALTER TABLE blob_uploads ADD COLUMN IF NOT EXISTS blob_url TEXT;
ALTER TABLE blob_uploads ADD COLUMN IF NOT EXISTS content_type TEXT;
ALTER TABLE blob_uploads ADD COLUMN IF NOT EXISTS size_bytes INTEGER;
ALTER TABLE blob_uploads ADD COLUMN IF NOT EXISTS status TEXT;
ALTER TABLE blob_uploads ADD COLUMN IF NOT EXISTS error_reason TEXT;
ALTER TABLE blob_uploads ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE blob_uploads ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE blob_uploads ADD COLUMN IF NOT EXISTS referenced_at TIMESTAMPTZ;

ALTER TABLE blob_uploads DROP CONSTRAINT IF EXISTS blob_uploads_status_check;
ALTER TABLE blob_uploads ADD CONSTRAINT blob_uploads_status_check
  CHECK (status IN ('pending', 'ready', 'referenced', 'failed'));

-- Verified Guest Reviews Table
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
);

CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_reservation_id ON reviews(reservation_id);

