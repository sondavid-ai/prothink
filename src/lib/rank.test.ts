import assert from "node:assert/strict";
import test from "node:test";
import { buildProteinCart } from "./cart";
import { applyGoal, formatMovement, rankEntries, weeklyMovement } from "./rank";
import type { CatalogEntry, FxRate, RankedEntry } from "./types";

const rates: FxRate[] = [
  { currency: "USD", usdPerUnit: 1, asOf: "2026-11-30", source: "test" },
  { currency: "GBP", usdPerUnit: 2, asOf: "2026-11-30", source: "test" },
];

function food(partial: Partial<CatalogEntry> & Pick<CatalogEntry, "slug" | "proteinGrams" | "prices">): CatalogEntry {
  return {
    name: partial.slug,
    store: "Test",
    country: "US",
    category: "eggs-dairy",
    packageLabel: "1",
    packageGrams: 100,
    kcal: partial.kcal ?? null,
    currency: "USD",
    barcode: null,
    servingSizeG: null,
    servingsPerPack: null,
    notes: "",
    ...partial,
  };
}

test("protein per dollar uses the latest price and the stored FX rate", () => {
  const ranked = rankEntries(
    [
      food({
        slug: "dear",
        proteinGrams: 100,
        prices: [{ priceLocal: 2, currency: "GBP", checkedOn: "2026-11-01", sourceUrl: "https://example.com/a" }],
      }),
      food({
        slug: "cheap",
        proteinGrams: 50,
        prices: [
          { priceLocal: 5, currency: "USD", checkedOn: "2026-10-01", sourceUrl: "https://example.com/b" },
          { priceLocal: 2, currency: "USD", checkedOn: "2026-11-01", sourceUrl: "https://example.com/b" },
        ],
      }),
    ],
    rates,
  );
  assert.equal(ranked[0]?.slug, "cheap");
  assert.equal(ranked[0]?.proteinPerUsd, 25);
  assert.equal(ranked[1]?.proteinPerUsd, 25);
  assert.equal(ranked[1]?.priceUsd, 4);
});

test("weekly movement is empty when nothing was checked a week earlier", () => {
  const ranked = rankEntries(
    [
      food({
        slug: "only",
        proteinGrams: 10,
        prices: [{ priceLocal: 1, currency: "USD", checkedOn: "2026-11-30", sourceUrl: "https://example.com/a" }],
      }),
    ],
    rates,
  );
  const movement = weeklyMovement(ranked, rates, "2026-11-30");
  assert.deepEqual(movement.bySlug, {});
  assert.equal(movement.biggestDrop, null);
});

test("weekly movement reports rank and a real price drop", () => {
  const entries = [
    food({
      slug: "fell",
      proteinGrams: 20,
      prices: [
        { priceLocal: 4, currency: "USD", checkedOn: "2026-11-01", sourceUrl: "https://example.com/a" },
        { priceLocal: 2, currency: "USD", checkedOn: "2026-11-20", sourceUrl: "https://example.com/a" },
      ],
    }),
    food({
      slug: "rose",
      proteinGrams: 10,
      prices: [
        { priceLocal: 1, currency: "USD", checkedOn: "2026-11-01", sourceUrl: "https://example.com/b" },
        { priceLocal: 5, currency: "USD", checkedOn: "2026-11-20", sourceUrl: "https://example.com/b" },
      ],
    }),
  ];
  const ranked = rankEntries(entries, rates);
  const movement = weeklyMovement(ranked, rates, "2026-11-20");
  assert.equal(movement.bySlug.fell?.priceDeltaUsd, -2);
  assert.equal(movement.bySlug.fell?.rankDelta, 1);
  assert.equal(movement.biggestDrop?.slug, "fell");
  assert.equal(formatMovement(movement.bySlug.fell!), "▲1 · −$2.00");
});

test("cutting keeps foods at 10g protein per 100 kcal and sorts by protein per dollar", () => {
  const ranked = rankEntries(
    [
      food({
        slug: "fatty",
        proteinGrams: 10,
        kcal: 200,
        prices: [{ priceLocal: 1, currency: "USD", checkedOn: "2026-11-01", sourceUrl: "https://example.com/a" }],
      }),
      food({
        slug: "lean-dear",
        proteinGrams: 30,
        kcal: 100,
        prices: [{ priceLocal: 3, currency: "USD", checkedOn: "2026-11-01", sourceUrl: "https://example.com/b" }],
      }),
      food({
        slug: "lean-cheap",
        proteinGrams: 20,
        kcal: 100,
        prices: [{ priceLocal: 1, currency: "USD", checkedOn: "2026-11-01", sourceUrl: "https://example.com/c" }],
      }),
      food({
        slug: "unknown",
        proteinGrams: 40,
        kcal: null,
        prices: [{ priceLocal: 1, currency: "USD", checkedOn: "2026-11-01", sourceUrl: "https://example.com/d" }],
      }),
    ],
    rates,
  );
  const cut = applyGoal(ranked, "cut", "proteinPerUsd");
  assert.deepEqual(cut.rows.map((row) => row.slug), ["lean-cheap", "lean-dear"]);
  assert.equal(cut.hiddenForMissingKcal, 1);
  assert.equal(cut.rows[0]?.proteinPer100kcal, 20);
});

test("bulking score averages normalized protein per dollar and calories per dollar", () => {
  const ranked = rankEntries(
    [
      food({
        slug: "protein",
        proteinGrams: 40,
        kcal: 100,
        prices: [{ priceLocal: 2, currency: "USD", checkedOn: "2026-11-01", sourceUrl: "https://example.com/a" }],
      }),
      food({
        slug: "calories",
        proteinGrams: 10,
        kcal: 400,
        prices: [{ priceLocal: 2, currency: "USD", checkedOn: "2026-11-01", sourceUrl: "https://example.com/b" }],
      }),
      food({
        slug: "both",
        proteinGrams: 40,
        kcal: 400,
        prices: [{ priceLocal: 2, currency: "USD", checkedOn: "2026-11-01", sourceUrl: "https://example.com/c" }],
      }),
    ],
    rates,
  );
  const bulk = applyGoal(ranked, "bulk", "proteinPerUsd");
  assert.equal(bulk.rows[0]?.slug, "both");
  assert.equal(bulk.hiddenForMissingKcal, 0);
});

test("a twenty dollar cart spends the best protein per dollar first", () => {
  const ranked = rankEntries(
    [
      food({
        slug: "best",
        proteinGrams: 40,
        prices: [{ priceLocal: 8, currency: "USD", checkedOn: "2026-11-01", sourceUrl: "https://example.com/a" }],
      }),
      food({
        slug: "next",
        proteinGrams: 10,
        prices: [{ priceLocal: 5, currency: "USD", checkedOn: "2026-11-01", sourceUrl: "https://example.com/b" }],
      }),
      food({
        slug: "too-big",
        proteinGrams: 100,
        prices: [{ priceLocal: 30, currency: "USD", checkedOn: "2026-11-01", sourceUrl: "https://example.com/c" }],
      }),
    ],
    rates,
  ) as RankedEntry[];
  const cart = buildProteinCart(ranked, 20);
  assert.equal(cart.lines[0]?.entry.slug, "best");
  assert.equal(cart.lines[0]?.quantity, 2);
  assert.equal(cart.spent, 16);
  assert.equal(cart.proteinGrams, 80);
  assert.equal(cart.lines.some((line) => line.entry.slug === "too-big"), false);
});

test("a peso budget spends the shelf price", () => {
  const ranked = rankEntries(
    [
      food({
        slug: "can",
        country: "PH",
        currency: "PHP",
        proteinGrams: 20,
        prices: [{ priceLocal: 50, currency: "PHP", checkedOn: "2026-11-01", sourceUrl: "https://example.com/a" }],
      }),
    ],
    [...rates, { currency: "PHP", usdPerUnit: 0.02, asOf: "2026-11-30", source: "test" }],
  );
  const cart = buildProteinCart(ranked, 100);
  assert.equal(cart.lines[0]?.quantity, 2);
  assert.equal(cart.spent, 100);
});
