-- Optional outbound links for products (Play, website, App Store badges, etc.)
ALTER TABLE products ADD COLUMN IF NOT EXISTS links JSONB NOT NULL DEFAULT '[]'::jsonb;
