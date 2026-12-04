-- The category column already exists. This maps the old labels onto the fixed list
-- and rejects anything outside it. Ranking is unchanged.

UPDATE entries SET category = CASE category
  WHEN 'poultry' THEN 'meat'
  WHEN 'meat' THEN 'meat'
  WHEN 'fish' THEN 'fish'
  WHEN 'canned-fish' THEN 'fish'
  WHEN 'eggs' THEN 'eggs-dairy'
  WHEN 'dairy' THEN 'eggs-dairy'
  WHEN 'legumes' THEN 'plant'
  WHEN 'nuts' THEN 'plant'
  WHEN 'soy' THEN 'plant'
  WHEN 'supplements' THEN 'drinks'
  WHEN 'snacks' THEN 'snacks'
  WHEN 'other' THEN 'other'
  ELSE 'other'
END
WHERE category NOT IN ('meat', 'fish', 'eggs-dairy', 'plant', 'drinks', 'snacks', 'other');

--> statement-breakpoint

UPDATE submissions SET category = CASE category
  WHEN 'poultry' THEN 'meat'
  WHEN 'meat' THEN 'meat'
  WHEN 'fish' THEN 'fish'
  WHEN 'canned-fish' THEN 'fish'
  WHEN 'eggs' THEN 'eggs-dairy'
  WHEN 'dairy' THEN 'eggs-dairy'
  WHEN 'legumes' THEN 'plant'
  WHEN 'nuts' THEN 'plant'
  WHEN 'soy' THEN 'plant'
  WHEN 'supplements' THEN 'drinks'
  WHEN 'snacks' THEN 'snacks'
  WHEN 'other' THEN 'other'
  ELSE 'other'
END
WHERE category NOT IN ('meat', 'fish', 'eggs-dairy', 'plant', 'drinks', 'snacks', 'other');

--> statement-breakpoint

ALTER TABLE entries DROP CONSTRAINT IF EXISTS entries_category_check;

--> statement-breakpoint

ALTER TABLE entries ADD CONSTRAINT entries_category_check
  CHECK (category IN ('meat', 'fish', 'eggs-dairy', 'plant', 'drinks', 'snacks', 'other'));

--> statement-breakpoint

ALTER TABLE submissions DROP CONSTRAINT IF EXISTS submissions_category_check;

--> statement-breakpoint

ALTER TABLE submissions ADD CONSTRAINT submissions_category_check
  CHECK (category IN ('meat', 'fish', 'eggs-dairy', 'plant', 'drinks', 'snacks', 'other'));
