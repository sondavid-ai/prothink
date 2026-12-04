-- ProTh!nk initial schema.
-- Applied by `npm run db:migrate` (statements split on the breakpoint marker).

CREATE TABLE IF NOT EXISTS entries (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  store TEXT NOT NULL,
  country TEXT NOT NULL,
  category TEXT NOT NULL,
  package_label TEXT NOT NULL,
  package_grams NUMERIC(10, 2),
  protein_grams NUMERIC(10, 2) NOT NULL,
  currency TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

--> statement-breakpoint

CREATE TABLE IF NOT EXISTS price_history (
  id SERIAL PRIMARY KEY,
  entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  price_local NUMERIC(12, 4) NOT NULL,
  currency TEXT NOT NULL,
  checked_on DATE NOT NULL,
  source_url TEXT NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

--> statement-breakpoint

CREATE INDEX IF NOT EXISTS price_history_entry_checked
  ON price_history (entry_id, checked_on DESC, id DESC);

--> statement-breakpoint

CREATE TABLE IF NOT EXISTS submissions (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  store TEXT NOT NULL,
  country TEXT NOT NULL,
  category TEXT NOT NULL,
  package_label TEXT NOT NULL,
  package_grams NUMERIC(10, 2),
  price_local NUMERIC(12, 4) NOT NULL,
  currency TEXT NOT NULL,
  protein_grams NUMERIC(10, 2) NOT NULL,
  source_url TEXT NOT NULL,
  submitter_email TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  reviewer_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);

--> statement-breakpoint

CREATE INDEX IF NOT EXISTS submissions_status_created
  ON submissions (status, created_at DESC);

--> statement-breakpoint

CREATE TABLE IF NOT EXISTS signups (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  resend_contact_id TEXT,
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

--> statement-breakpoint

CREATE TABLE IF NOT EXISTS zero_result_searches (
  id SERIAL PRIMARY KEY,
  query TEXT NOT NULL,
  country TEXT,
  store TEXT,
  category TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

--> statement-breakpoint

CREATE TABLE IF NOT EXISTS pageviews (
  id SERIAL PRIMARY KEY,
  path TEXT NOT NULL,
  viewed_on DATE NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  UNIQUE (path, viewed_on)
);

--> statement-breakpoint

CREATE TABLE IF NOT EXISTS sponsor_weeks (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  bar_text TEXT NOT NULL,
  newsletter_line TEXT NOT NULL DEFAULT '',
  week_start DATE NOT NULL,
  active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (slug, week_start)
);

--> statement-breakpoint

CREATE TABLE IF NOT EXISTS sponsor_clicks (
  id SERIAL PRIMARY KEY,
  sponsor_slug TEXT NOT NULL,
  referrer TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

--> statement-breakpoint

CREATE INDEX IF NOT EXISTS sponsor_clicks_slug_created
  ON sponsor_clicks (sponsor_slug, created_at DESC);

--> statement-breakpoint

CREATE TABLE IF NOT EXISTS sponsor_inquiries (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

--> statement-breakpoint

CREATE TABLE IF NOT EXISTS errors (
  id SERIAL PRIMARY KEY,
  message TEXT NOT NULL,
  detail TEXT,
  path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

--> statement-breakpoint

CREATE TABLE IF NOT EXISTS fx_rates (
  id SERIAL PRIMARY KEY,
  currency TEXT NOT NULL,
  usd_per_unit NUMERIC(16, 8) NOT NULL,
  as_of DATE NOT NULL,
  source TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (currency, as_of)
);
