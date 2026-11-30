-- Pack calories, sponsor product, and the search that led someone to sign up.

ALTER TABLE entries ADD COLUMN IF NOT EXISTS kcal NUMERIC(10, 2);

--> statement-breakpoint

ALTER TABLE submissions ADD COLUMN IF NOT EXISTS kcal NUMERIC(10, 2);

--> statement-breakpoint

ALTER TABLE sponsor_weeks ADD COLUMN IF NOT EXISTS product_slug TEXT;

--> statement-breakpoint

ALTER TABLE signups ADD COLUMN IF NOT EXISTS search_query TEXT;

--> statement-breakpoint

ALTER TABLE zero_result_searches ADD COLUMN IF NOT EXISTS email TEXT;
