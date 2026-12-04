-- Barcode from a scan. Null until someone scans or an admin records one.
-- An approved submission copies its barcode onto the board entry.

ALTER TABLE submissions ADD COLUMN IF NOT EXISTS barcode TEXT;

--> statement-breakpoint

ALTER TABLE entries ADD COLUMN IF NOT EXISTS barcode TEXT;
