-- Anonymous counts of which chains people say they shop at. No visitor identity.

CREATE TABLE IF NOT EXISTS store_choice_counts (
  country TEXT NOT NULL,
  store TEXT NOT NULL,
  picks INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (country, store)
);
