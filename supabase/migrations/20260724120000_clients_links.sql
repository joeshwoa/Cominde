-- Optional outbound links for client case studies (Play, website, badges, etc.)
ALTER TABLE clients ADD COLUMN IF NOT EXISTS links JSONB NOT NULL DEFAULT '[]'::jsonb;
