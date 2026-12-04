-- A scanned submission keeps the extracted numbers and, when Blob is configured, the photos.
-- Nothing here is published until an admin approves it.

ALTER TABLE submissions ADD COLUMN IF NOT EXISTS scanned BOOLEAN NOT NULL DEFAULT false;

--> statement-breakpoint

ALTER TABLE submissions ADD COLUMN IF NOT EXISTS price_photo_url TEXT;

--> statement-breakpoint

ALTER TABLE submissions ADD COLUMN IF NOT EXISTS label_photo_url TEXT;
