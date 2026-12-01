import "dotenv/config";
import { neon } from "@neondatabase/serverless";
import { SEED_ENTRIES, SEED_FX, SEED_SPONSOR, assertSeed } from "../src/lib/seed-data";
import { migrate } from "./migrate";

async function seed(): Promise<void> {
  assertSeed();
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is not set. The website still serves the checked seed list without Postgres.");
    process.exit(1);
  }
  await migrate();
  const sql = neon(url);

  for (const rate of SEED_FX) {
    await sql`
      INSERT INTO fx_rates (currency, usd_per_unit, as_of, source)
      VALUES (${rate.currency}, ${rate.usdPerUnit}, ${rate.asOf}, ${rate.source})
      ON CONFLICT (currency, as_of) DO UPDATE SET
        usd_per_unit = EXCLUDED.usd_per_unit,
        source = EXCLUDED.source
    `;
  }

  for (const entry of SEED_ENTRIES) {
    const existing = await sql`SELECT id FROM entries WHERE slug = ${entry.slug}`;
    let entryId = Number(existing[0]?.id);
    if (existing[0]) {
      await sql`
        UPDATE entries SET
          name = ${entry.name},
          store = ${entry.store},
          country = ${entry.country},
          category = ${entry.category},
          package_label = ${entry.packageLabel},
          package_grams = ${entry.packageGrams},
          protein_grams = ${entry.proteinGrams},
          kcal = ${entry.kcal},
          currency = ${entry.currency},
          barcode = ${entry.barcode},
          serving_size_g = ${entry.servingSizeG},
          servings_per_pack = ${entry.servingsPerPack},
          notes = ${entry.notes},
          updated_at = now()
        WHERE id = ${entryId}
      `;
    } else {
      const inserted = await sql`
        INSERT INTO entries (
          slug, name, store, country, category, package_label, package_grams,
          protein_grams, kcal, currency, barcode, serving_size_g, servings_per_pack, notes
        ) VALUES (
          ${entry.slug}, ${entry.name}, ${entry.store}, ${entry.country}, ${entry.category},
          ${entry.packageLabel}, ${entry.packageGrams}, ${entry.proteinGrams}, ${entry.kcal}, ${entry.currency},
          ${entry.barcode}, ${entry.servingSizeG}, ${entry.servingsPerPack}, ${entry.notes}
        )
        RETURNING id
      `;
      entryId = Number(inserted[0]?.id);
    }

    for (const price of entry.prices) {
      await sql`
        INSERT INTO price_history (entry_id, price_local, currency, checked_on, source_url, note)
        SELECT ${entryId}, ${price.priceLocal}, ${price.currency}, ${price.checkedOn}, ${price.sourceUrl}, ${price.note ?? null}
        WHERE NOT EXISTS (
          SELECT 1 FROM price_history
          WHERE entry_id = ${entryId}
            AND checked_on = ${price.checkedOn}
            AND source_url = ${price.sourceUrl}
        )
      `;
    }
  }

  await sql`UPDATE sponsor_weeks SET active = false WHERE NOT (slug = ${SEED_SPONSOR.slug} AND week_start = ${SEED_SPONSOR.weekStart})`;
  await sql`
    INSERT INTO sponsor_weeks (slug, name, url, tagline, bar_text, newsletter_line, week_start, active, product_slug)
    VALUES (
      ${SEED_SPONSOR.slug}, ${SEED_SPONSOR.name}, ${SEED_SPONSOR.url}, ${SEED_SPONSOR.tagline},
      ${SEED_SPONSOR.barText}, ${SEED_SPONSOR.newsletterLine}, ${SEED_SPONSOR.weekStart}, ${SEED_SPONSOR.active},
      ${SEED_SPONSOR.productSlug}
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

  console.log(`Seeded ${SEED_ENTRIES.length} foods, ${SEED_FX.length} FX rates, and the sponsor bar.`);
}

seed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
