import { SEED_ENTRIES, SEED_FX, SEED_SPONSOR } from "./seed-data";
import { getSql, type Sql } from "./db";
import { fxAsOf, rankEntries } from "./rank";
import type {
  BoardSource,
  CatalogEntry,
  Category,
  Country,
  Currency,
  FxRate,
  PublicStats,
  RankedEntry,
  Sponsor,
} from "./types";
import { CATEGORIES, COUNTRIES, CURRENCIES } from "./types";

export type Catalog = {
  entries: RankedEntry[];
  fx: FxRate[];
  fxAsOf: string;
  source: BoardSource;
  notice: string | null;
};

type SqlRow = Record<string, unknown>;

function num(value: unknown): number {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function text(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (value == null) return "";
  return String(value);
}

function nullableNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  return num(value);
}

function sponsorFromRow(row: SqlRow, active: boolean): Sponsor {
  return {
    slug: text(row.slug),
    name: text(row.name),
    url: text(row.url),
    tagline: text(row.tagline),
    barText: text(row.bar_text),
    newsletterLine: text(row.newsletter_line) || `Sponsored by ${text(row.name)}.`,
    weekStart: text(row.week_start).slice(0, 10),
    active,
    productSlug: text(row.product_slug) || null,
  };
}

function isCountry(value: string): value is Country {
  return (COUNTRIES as readonly string[]).includes(value);
}

function isCurrency(value: string): value is Currency {
  return (CURRENCIES as readonly string[]).includes(value);
}

function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

async function rememberError(message: string, detail: string, path: string): Promise<void> {
  const sql = getSql();
  if (!sql) return;
  try {
    await sql`
      INSERT INTO errors (message, detail, path)
      VALUES (${message.slice(0, 500)}, ${detail.slice(0, 2000)}, ${path.slice(0, 200)})
    `;
  } catch (error) {
    console.error("ProTh!nk could not store an error row", error);
  }
}

function seedCatalog(): Catalog {
  return {
    entries: rankEntries(SEED_ENTRIES, SEED_FX),
    fx: SEED_FX,
    fxAsOf: fxAsOf(SEED_FX),
    source: "seed",
    notice: null,
  };
}

function groupEntries(rows: SqlRow[]): CatalogEntry[] {
  const bySlug = new Map<string, CatalogEntry>();
  for (const row of rows) {
    const country = text(row.country);
    const currency = text(row.currency);
    const category = text(row.category);
    const priceCurrency = text(row.price_currency);
    if (!isCountry(country) || !isCurrency(currency) || !isCategory(category) || !isCurrency(priceCurrency)) {
      continue;
    }
    const slug = text(row.slug);
    let entry = bySlug.get(slug);
    if (!entry) {
      entry = {
        slug,
        name: text(row.name),
        store: text(row.store),
        country,
        category,
        packageLabel: text(row.package_label),
        packageGrams: nullableNumber(row.package_grams),
        proteinGrams: num(row.protein_grams),
        kcal: nullableNumber(row.kcal),
        barcode: text(row.barcode) || null,
        servingSizeG: nullableNumber(row.serving_size_g),
        servingsPerPack: nullableNumber(row.servings_per_pack),
        currency,
        notes: text(row.notes),
        prices: [],
      };
      bySlug.set(slug, entry);
    }
    entry.prices.push({
      priceLocal: num(row.price_local),
      currency: priceCurrency,
      checkedOn: text(row.checked_on).slice(0, 10),
      sourceUrl: text(row.source_url),
      note: text(row.price_note) || undefined,
    });
  }
  return [...bySlug.values()];
}

async function readFx(sql: Sql): Promise<FxRate[]> {
  const rows = await sql`
    SELECT currency, usd_per_unit, as_of::text AS as_of, source
    FROM fx_rates
    ORDER BY as_of ASC
  `;
  return (rows as SqlRow[])
    .map((row) => {
      const currency = text(row.currency);
      if (!isCurrency(currency)) return null;
      return {
        currency,
        usdPerUnit: num(row.usd_per_unit),
        asOf: text(row.as_of).slice(0, 10),
        source: text(row.source),
      } satisfies FxRate;
    })
    .filter((rate): rate is FxRate => rate != null && rate.usdPerUnit > 0);
}

export async function getCatalog(): Promise<Catalog> {
  const sql = getSql();
  if (!sql) return seedCatalog();
  try {
    const [entryRows, rates] = await Promise.all([
      sql`
        SELECT
          e.slug, e.name, e.store, e.country, e.category, e.package_label,
          e.package_grams, e.protein_grams, e.kcal, e.currency, e.notes, e.barcode,
          e.serving_size_g, e.servings_per_pack,
          ph.price_local, ph.currency AS price_currency, ph.checked_on::text AS checked_on,
          ph.source_url, ph.note AS price_note
        FROM entries e
        JOIN price_history ph ON ph.entry_id = e.id
        ORDER BY e.slug, ph.checked_on ASC, ph.id ASC
      `,
      readFx(sql),
    ]);
    const entries = groupEntries(entryRows as SqlRow[]);
    const fx = rates.length > 0 ? rates : SEED_FX;
    return {
      entries: rankEntries(entries, fx),
      fx,
      fxAsOf: fxAsOf(fx),
      source: "database",
      notice: entries.length === 0 ? "The database is connected and has no foods yet. Run npm run db:seed." : null,
    };
  } catch (error) {
    console.error("ProTh!nk fell back to seed data", error);
    await rememberError("catalog read failed", error instanceof Error ? error.message : "unknown", "/");
    return {
      ...seedCatalog(),
      notice: "The database is set but not ready, so this is the checked seed list.",
    };
  }
}

export async function getFood(slug: string): Promise<RankedEntry | null> {
  const catalog = await getCatalog();
  return catalog.entries.find((entry) => entry.slug === slug) ?? null;
}

export async function getActiveSponsor(): Promise<Sponsor | null> {
  const sql = getSql();
  if (!sql) return SEED_SPONSOR;
  try {
    const rows = (await sql`
      SELECT slug, name, url, tagline, bar_text, newsletter_line, week_start::text AS week_start, active, product_slug
      FROM sponsor_weeks
      WHERE active = true
      ORDER BY week_start DESC, id DESC
      LIMIT 1
    `) as SqlRow[];
    const row = rows[0];
    if (!row) return null;
    return sponsorFromRow(row, true);
  } catch (error) {
    console.error("ProTh!nk sponsor read failed", error);
    return SEED_SPONSOR;
  }
}

export async function getSponsorBySlug(slug: string): Promise<Sponsor | null> {
  const active = await getActiveSponsor();
  if (active?.slug === slug) return active;
  const sql = getSql();
  if (!sql) return slug === SEED_SPONSOR.slug ? SEED_SPONSOR : null;
  try {
    const rows = (await sql`
      SELECT slug, name, url, tagline, bar_text, newsletter_line, week_start::text AS week_start, active, product_slug
      FROM sponsor_weeks
      WHERE slug = ${slug}
      ORDER BY week_start DESC
      LIMIT 1
    `) as SqlRow[];
    const row = rows[0];
    if (!row) return slug === SEED_SPONSOR.slug ? SEED_SPONSOR : null;
    return sponsorFromRow(row, Boolean(row.active));
  } catch {
    return slug === SEED_SPONSOR.slug ? SEED_SPONSOR : null;
  }
}

export async function getPublicStats(): Promise<PublicStats> {
  const sql = getSql();
  if (!sql) return { subscribers: null, monthlyPageviews: null, clicks: null, ctr: null, source: "seed" };
  try {
    const rows = (await sql`
      SELECT
        (SELECT count(*)::int FROM signups) AS subscribers,
        (
          SELECT coalesce(sum(views), 0)::int
          FROM pageviews
          WHERE viewed_on >= date_trunc('month', CURRENT_DATE)::date
        ) AS monthly_pageviews,
        (SELECT count(*)::int FROM sponsor_clicks) AS clicks
    `) as SqlRow[];
    const subscribers = num(rows[0]?.subscribers);
    const monthlyPageviews = num(rows[0]?.monthly_pageviews);
    const clicks = num(rows[0]?.clicks);
    return {
      subscribers,
      monthlyPageviews,
      clicks,
      ctr: monthlyPageviews > 0 ? clicks / monthlyPageviews : null,
      source: "database",
    };
  } catch (error) {
    console.error("ProTh!nk stats read failed", error);
    return { subscribers: null, monthlyPageviews: null, clicks: null, ctr: null, source: "seed" };
  }
}

export async function recordPageview(path: string): Promise<void> {
  const sql = getSql();
  if (!sql) return;
  const clean = path.split("?")[0]?.slice(0, 180) || "/";
  if (!clean.startsWith("/")) return;
  try {
    await sql`
      INSERT INTO pageviews (path, viewed_on, views)
      VALUES (${clean}, CURRENT_DATE, 1)
      ON CONFLICT (path, viewed_on)
      DO UPDATE SET views = pageviews.views + 1
    `;
  } catch (error) {
    console.error("ProTh!nk pageview skipped", error);
  }
}

export async function recordSearchMiss(input: {
  query: string;
  country?: string;
  store?: string;
  category?: string;
}): Promise<boolean> {
  const sql = getSql();
  const query = input.query.trim().slice(0, 120);
  if (!query) return false;
  if (!sql) return false;
  try {
    await sql`
      INSERT INTO zero_result_searches (query, country, store, category)
      VALUES (${query}, ${input.country || null}, ${input.store || null}, ${input.category || null})
    `;
    return true;
  } catch (error) {
    console.error("ProTh!nk search miss skipped", error);
    return false;
  }
}

export async function recordClick(slug: string, referrer: string | null): Promise<void> {
  const sql = getSql();
  if (!sql) return;
  try {
    await sql`
      INSERT INTO sponsor_clicks (sponsor_slug, referrer)
      VALUES (${slug.slice(0, 80)}, ${referrer?.slice(0, 300) ?? null})
    `;
  } catch (error) {
    console.error("ProTh!nk click skipped", error);
  }
}

export type SubmissionInput = {
  name: string;
  store: string;
  country: Country;
  category: Category;
  packageLabel: string;
  packageGrams: number | null;
  priceLocal: number;
  currency: Currency;
  proteinGrams: number;
  kcal: number | null;
  sourceUrl: string;
  submitterEmail: string | null;
  scanned: boolean;
  pricePhotoUrl: string | null;
  labelPhotoUrl: string | null;
  barcode: string | null;
  servingSizeG: number | null;
  servingsPerPack: number | null;
};

export async function saveSubmission(input: SubmissionInput): Promise<{ stored: boolean }> {
  const sql = getSql();
  if (!sql) return { stored: false };
  await sql`
    INSERT INTO submissions (
      name, store, country, category, package_label, package_grams,
      price_local, currency, protein_grams, kcal, source_url, submitter_email,
      scanned, price_photo_url, label_photo_url, barcode, serving_size_g, servings_per_pack
    ) VALUES (
      ${input.name}, ${input.store}, ${input.country}, ${input.category}, ${input.packageLabel},
      ${input.packageGrams}, ${input.priceLocal}, ${input.currency}, ${input.proteinGrams}, ${input.kcal},
      ${input.sourceUrl}, ${input.submitterEmail}, ${input.scanned}, ${input.pricePhotoUrl}, ${input.labelPhotoUrl},
      ${input.barcode}, ${input.servingSizeG}, ${input.servingsPerPack}
    )
  `;
  return { stored: true };
}

export async function saveSignup(
  email: string,
  resendContactId: string | null,
  searchQuery: string | null = null,
): Promise<{ stored: boolean }> {
  const sql = getSql();
  if (!sql) return { stored: false };
  const query = searchQuery?.trim().slice(0, 120) || null;
  await sql`
    INSERT INTO signups (email, resend_contact_id, source, search_query)
    VALUES (${email}, ${resendContactId}, ${query ? "missed-search" : "website"}, ${query})
    ON CONFLICT (email) DO UPDATE SET
      resend_contact_id = COALESCE(EXCLUDED.resend_contact_id, signups.resend_contact_id),
      search_query = COALESCE(EXCLUDED.search_query, signups.search_query)
  `;
  if (query) {
    const updated = (await sql`
      UPDATE zero_result_searches
      SET email = ${email}
      WHERE id = (
        SELECT id FROM zero_result_searches
        WHERE lower(query) = lower(${query})
        ORDER BY created_at DESC
        LIMIT 1
      )
      RETURNING id
    `) as SqlRow[];
    if (!updated[0]) {
      await sql`
        INSERT INTO zero_result_searches (query, email)
        VALUES (${query}, ${email})
      `;
    }
  }
  return { stored: true };
}

export async function saveInquiry(input: {
  name: string;
  email: string;
  company: string | null;
  message: string;
}): Promise<{ stored: boolean }> {
  const sql = getSql();
  if (!sql) return { stored: false };
  await sql`
    INSERT INTO sponsor_inquiries (name, email, company, message)
    VALUES (${input.name}, ${input.email}, ${input.company}, ${input.message})
  `;
  return { stored: true };
}

export async function listQueue(): Promise<SqlRow[]> {
  const sql = getSql();
  if (!sql) return [];
  return (await sql`
    SELECT id, name, store, country, category, package_label, package_grams,
           price_local, currency, protein_grams, kcal, source_url, submitter_email,
           status, scanned, price_photo_url, label_photo_url, barcode, reviewer_note, created_at
    FROM submissions
    WHERE status = 'pending'
    ORDER BY created_at ASC
  `) as SqlRow[];
}

export function slugify(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "food";
}

export async function reviewSubmission(
  id: number,
  decision: "approve" | "reject",
  reviewerNote: string | null,
  categoryOverride?: Category | null,
): Promise<{ ok: true; slug?: string } | { ok: false; error: string }> {
  const sql = getSql();
  if (!sql) return { ok: false, error: "Database is not connected." };
  const rows = (await sql`SELECT * FROM submissions WHERE id = ${id}`) as SqlRow[];
  const sub = rows[0];
  if (!sub) return { ok: false, error: "Submission not found." };
  if (text(sub.status) !== "pending") return { ok: false, error: "That submission is already reviewed." };

  if (decision === "reject") {
    await sql`
      UPDATE submissions
      SET status = 'rejected', reviewer_note = ${reviewerNote}, reviewed_at = now()
      WHERE id = ${id}
    `;
    return { ok: true };
  }

  const country = text(sub.country);
  const currency = text(sub.currency);
  const category = categoryOverride && isCategory(categoryOverride) ? categoryOverride : text(sub.category);
  if (categoryOverride && category !== text(sub.category)) {
    await sql`UPDATE submissions SET category = ${category} WHERE id = ${id}`;
    sub.category = category;
  }
  if (!isCountry(country) || !isCurrency(currency) || !isCategory(category)) {
    return { ok: false, error: "Submission has a country, currency, or category this app does not rank." };
  }

  const slug = slugify(`${text(sub.name)}-${text(sub.store)}-${country}`);
  const existing = (await sql`SELECT id FROM entries WHERE slug = ${slug}`) as SqlRow[];
  let entryId = num(existing[0]?.id);
  if (existing[0]) {
    await sql`
      UPDATE entries SET
        name = ${text(sub.name)},
        store = ${text(sub.store)},
        country = ${country},
        category = ${category},
        package_label = ${text(sub.package_label)},
        package_grams = ${nullableNumber(sub.package_grams)},
        protein_grams = ${num(sub.protein_grams)},
        kcal = ${nullableNumber(sub.kcal)},
        barcode = ${text(sub.barcode) || null},
        serving_size_g = ${nullableNumber(sub.serving_size_g)},
        servings_per_pack = ${nullableNumber(sub.servings_per_pack)},
        currency = ${currency},
        notes = ${reviewerNote ?? "Approved from a reader submission."},
        updated_at = now()
      WHERE id = ${entryId}
    `;
  } else {
    const inserted = (await sql`
      INSERT INTO entries (
        slug, name, store, country, category, package_label, package_grams,
        protein_grams, kcal, barcode, serving_size_g, servings_per_pack, currency, notes
      ) VALUES (
        ${slug}, ${text(sub.name)}, ${text(sub.store)}, ${country}, ${category},
        ${text(sub.package_label)}, ${nullableNumber(sub.package_grams)},
        ${num(sub.protein_grams)}, ${nullableNumber(sub.kcal)}, ${text(sub.barcode) || null},
        ${nullableNumber(sub.serving_size_g)}, ${nullableNumber(sub.servings_per_pack)}, ${currency},
        ${reviewerNote ?? "Approved from a reader submission."}
      )
      RETURNING id
    `) as SqlRow[];
    entryId = num(inserted[0]?.id);
  }

  await sql`
    INSERT INTO price_history (entry_id, price_local, currency, checked_on, source_url, note)
    VALUES (
      ${entryId}, ${num(sub.price_local)}, ${currency}, CURRENT_DATE, ${text(sub.source_url)},
      ${"Approved reader submission."}
    )
  `;
  await sql`
    UPDATE submissions
    SET status = 'approved', reviewer_note = ${reviewerNote}, reviewed_at = now()
    WHERE id = ${id}
  `;
  return { ok: true, slug };
}

export async function adminStats(): Promise<Record<string, number>> {
  const sql = getSql();
  if (!sql) {
    return { subscribers: 0, monthlyPageviews: 0, pending: 0, entries: SEED_ENTRIES.length, clicks: 0, inquiries: 0 };
  }
  const rows = (await sql`
    SELECT
      (SELECT count(*)::int FROM signups) AS subscribers,
      (SELECT coalesce(sum(views), 0)::int FROM pageviews WHERE viewed_on >= date_trunc('month', CURRENT_DATE)::date) AS monthly_pageviews,
      (SELECT count(*)::int FROM submissions WHERE status = 'pending') AS pending,
      (SELECT count(*)::int FROM entries) AS entries,
      (SELECT count(*)::int FROM sponsor_clicks) AS clicks,
      (SELECT count(*)::int FROM sponsor_inquiries) AS inquiries,
      (SELECT count(*)::int FROM errors) AS errors
  `) as SqlRow[];
  const row = rows[0] ?? {};
  return {
    subscribers: num(row.subscribers),
    monthlyPageviews: num(row.monthly_pageviews),
    pending: num(row.pending),
    entries: num(row.entries),
    clicks: num(row.clicks),
    inquiries: num(row.inquiries),
    errors: num(row.errors),
  };
}

export async function listSearches(limit = 50): Promise<SqlRow[]> {
  const sql = getSql();
  if (!sql) return [];
  return (await sql`
    SELECT query, country, store, category, count(*)::int AS hits, max(created_at) AS last_seen
    FROM zero_result_searches
    GROUP BY query, country, store, category
    ORDER BY hits DESC, last_seen DESC
    LIMIT ${limit}
  `) as SqlRow[];
}

export async function listSponsors(): Promise<SqlRow[]> {
  const sql = getSql();
  if (!sql) return [];
  return (await sql`
    SELECT id, slug, name, url, tagline, bar_text, newsletter_line, week_start::text AS week_start, active, product_slug
    FROM sponsor_weeks
    ORDER BY week_start DESC, id DESC
  `) as SqlRow[];
}

export async function saveSponsor(input: Sponsor): Promise<void> {
  const sql = getSql();
  if (!sql) throw new Error("Database is not connected.");
  if (input.active) {
    await sql`UPDATE sponsor_weeks SET active = false WHERE NOT (slug = ${input.slug} AND week_start = ${input.weekStart})`;
  }
  await sql`
    INSERT INTO sponsor_weeks (slug, name, url, tagline, bar_text, newsletter_line, week_start, active, product_slug)
    VALUES (
      ${input.slug}, ${input.name}, ${input.url}, ${input.tagline}, ${input.barText},
      ${input.newsletterLine}, ${input.weekStart}, ${input.active}, ${input.productSlug}
    )
    ON CONFLICT (slug, week_start) DO UPDATE SET
      name = EXCLUDED.name,
      url = EXCLUDED.url,
      tagline = EXCLUDED.tagline,
      bar_text = EXCLUDED.bar_text,
      newsletter_line = EXCLUDED.newsletter_line,
      active = EXCLUDED.active,
      product_slug = EXCLUDED.product_slug
  `;
}

export type EntryWrite = {
  slug: string;
  name: string;
  store: string;
  country: Country;
  category: Category;
  packageLabel: string;
  packageGrams: number | null;
  proteinGrams: number;
  kcal: number | null;
  currency: Currency;
  priceLocal: number;
  checkedOn: string;
  sourceUrl: string;
  notes: string;
};

export async function upsertEntry(input: EntryWrite): Promise<void> {
  const sql = getSql();
  if (!sql) throw new Error("Database is not connected.");
  const existing = (await sql`SELECT id FROM entries WHERE slug = ${input.slug}`) as SqlRow[];
  let entryId = num(existing[0]?.id);
  if (existing[0]) {
    await sql`
      UPDATE entries SET
        name = ${input.name}, store = ${input.store}, country = ${input.country},
        category = ${input.category}, package_label = ${input.packageLabel},
        package_grams = ${input.packageGrams}, protein_grams = ${input.proteinGrams},
        kcal = ${input.kcal}, currency = ${input.currency}, notes = ${input.notes}, updated_at = now()
      WHERE id = ${entryId}
    `;
  } else {
    const inserted = (await sql`
      INSERT INTO entries (
        slug, name, store, country, category, package_label, package_grams,
        protein_grams, kcal, currency, notes
      ) VALUES (
        ${input.slug}, ${input.name}, ${input.store}, ${input.country}, ${input.category},
        ${input.packageLabel}, ${input.packageGrams}, ${input.proteinGrams}, ${input.kcal}, ${input.currency}, ${input.notes}
      ) RETURNING id
    `) as SqlRow[];
    entryId = num(inserted[0]?.id);
  }
  await sql`
    INSERT INTO price_history (entry_id, price_local, currency, checked_on, source_url, note)
    SELECT ${entryId}, ${input.priceLocal}, ${input.currency}, ${input.checkedOn}, ${input.sourceUrl}, ${"Admin update."}
    WHERE NOT EXISTS (
      SELECT 1 FROM price_history
      WHERE entry_id = ${entryId}
        AND checked_on = ${input.checkedOn}
        AND price_local = ${input.priceLocal}
        AND source_url = ${input.sourceUrl}
    )
  `;
}

export async function listFx(): Promise<SqlRow[]> {
  const sql = getSql();
  if (!sql) return SEED_FX.map((rate) => ({ ...rate, source: "seed" }));
  return (await sql`
    SELECT currency, usd_per_unit, as_of::text AS as_of, source
    FROM fx_rates
    ORDER BY currency, as_of DESC
  `) as SqlRow[];
}

export async function upsertFx(input: FxRate): Promise<void> {
  const sql = getSql();
  if (!sql) throw new Error("Database is not connected.");
  await sql`
    INSERT INTO fx_rates (currency, usd_per_unit, as_of, source)
    VALUES (${input.currency}, ${input.usdPerUnit}, ${input.asOf}, ${input.source})
    ON CONFLICT (currency, as_of) DO UPDATE SET
      usd_per_unit = EXCLUDED.usd_per_unit,
      source = EXCLUDED.source
  `;
}

export async function recordStoreChoices(country: Country, stores: string[]): Promise<boolean> {
  const sql = getSql();
  if (!sql || stores.length === 0) return false;
  try {
    for (const store of stores) {
      await sql`
        INSERT INTO store_choice_counts (country, store, picks)
        VALUES (${country}, ${store}, 1)
        ON CONFLICT (country, store) DO UPDATE SET
          picks = store_choice_counts.picks + 1,
          updated_at = now()
      `;
    }
    return true;
  } catch (error) {
    console.error("ProTh!nk store choice skipped", error);
    return false;
  }
}

export function databaseReady(): boolean {
  return Boolean(process.env.DATABASE_URL);
}
