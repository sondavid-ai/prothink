-- Servings are display-only. Ranking stays grams of protein per local money.
-- Null until a label or Open Food Facts states a serving size.

ALTER TABLE submissions ADD COLUMN IF NOT EXISTS servings_per_pack NUMERIC(8, 2);

--> statement-breakpoint

ALTER TABLE submissions ADD COLUMN IF NOT EXISTS serving_size_g NUMERIC(10, 2);

--> statement-breakpoint

ALTER TABLE entries ADD COLUMN IF NOT EXISTS servings_per_pack NUMERIC(8, 2);

--> statement-breakpoint

ALTER TABLE entries ADD COLUMN IF NOT EXISTS serving_size_g NUMERIC(10, 2);
