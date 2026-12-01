import {
  boolean,
  date,
  integer,
  numeric,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const entries = pgTable("entries", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  store: text("store").notNull(),
  country: text("country").notNull(),
  category: text("category").notNull(),
  packageLabel: text("package_label").notNull(),
  packageGrams: numeric("package_grams", { precision: 10, scale: 2 }),
  proteinGrams: numeric("protein_grams", { precision: 10, scale: 2 }).notNull(),
  kcal: numeric("kcal", { precision: 10, scale: 2 }),
  currency: text("currency").notNull(),
  notes: text("notes").notNull().default(""),
  barcode: text("barcode"),
  servingsPerPack: numeric("servings_per_pack", { precision: 8, scale: 2 }),
  servingSizeG: numeric("serving_size_g", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const priceHistory = pgTable("price_history", {
  id: serial("id").primaryKey(),
  entryId: integer("entry_id")
    .notNull()
    .references(() => entries.id, { onDelete: "cascade" }),
  priceLocal: numeric("price_local", { precision: 12, scale: 4 }).notNull(),
  currency: text("currency").notNull(),
  checkedOn: date("checked_on", { mode: "string" }).notNull(),
  sourceUrl: text("source_url").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const submissions = pgTable("submissions", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  store: text("store").notNull(),
  country: text("country").notNull(),
  category: text("category").notNull(),
  packageLabel: text("package_label").notNull(),
  packageGrams: numeric("package_grams", { precision: 10, scale: 2 }),
  priceLocal: numeric("price_local", { precision: 12, scale: 4 }).notNull(),
  currency: text("currency").notNull(),
  proteinGrams: numeric("protein_grams", { precision: 10, scale: 2 }).notNull(),
  kcal: numeric("kcal", { precision: 10, scale: 2 }),
  sourceUrl: text("source_url").notNull(),
  submitterEmail: text("submitter_email"),
  status: text("status").notNull().default("pending"),
  scanned: boolean("scanned").notNull().default(false),
  pricePhotoUrl: text("price_photo_url"),
  labelPhotoUrl: text("label_photo_url"),
  barcode: text("barcode"),
  servingsPerPack: numeric("servings_per_pack", { precision: 8, scale: 2 }),
  servingSizeG: numeric("serving_size_g", { precision: 10, scale: 2 }),
  reviewerNote: text("reviewer_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
});

export const signups = pgTable("signups", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  resendContactId: text("resend_contact_id"),
  source: text("source"),
  searchQuery: text("search_query"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const zeroResultSearches = pgTable("zero_result_searches", {
  id: serial("id").primaryKey(),
  query: text("query").notNull(),
  country: text("country"),
  store: text("store"),
  category: text("category"),
  email: text("email"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const pageviews = pgTable(
  "pageviews",
  {
    id: serial("id").primaryKey(),
    path: text("path").notNull(),
    viewedOn: date("viewed_on", { mode: "string" }).notNull(),
    views: integer("views").notNull().default(0),
  },
  (table) => [uniqueIndex("pageviews_path_day").on(table.path, table.viewedOn)],
);

export const sponsorWeeks = pgTable(
  "sponsor_weeks",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    url: text("url").notNull(),
    tagline: text("tagline").notNull().default(""),
    barText: text("bar_text").notNull(),
    newsletterLine: text("newsletter_line").notNull().default(""),
    weekStart: date("week_start", { mode: "string" }).notNull(),
    active: boolean("active").notNull().default(false),
    productSlug: text("product_slug"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("sponsor_weeks_slug_week").on(table.slug, table.weekStart)],
);

export const storeChoiceCounts = pgTable(
  "store_choice_counts",
  {
    country: text("country").notNull(),
    store: text("store").notNull(),
    picks: integer("picks").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.country, table.store] })],
);

export const sponsorClicks = pgTable("sponsor_clicks", {
  id: serial("id").primaryKey(),
  sponsorSlug: text("sponsor_slug").notNull(),
  referrer: text("referrer"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sponsorInquiries = pgTable("sponsor_inquiries", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  company: text("company"),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const errors = pgTable("errors", {
  id: serial("id").primaryKey(),
  message: text("message").notNull(),
  detail: text("detail"),
  path: text("path"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const fxRates = pgTable(
  "fx_rates",
  {
    id: serial("id").primaryKey(),
    currency: text("currency").notNull(),
    usdPerUnit: numeric("usd_per_unit", { precision: 16, scale: 8 }).notNull(),
    asOf: date("as_of", { mode: "string" }).notNull(),
    source: text("source").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("fx_rates_currency_day").on(table.currency, table.asOf)],
);
