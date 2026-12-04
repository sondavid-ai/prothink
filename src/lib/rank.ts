import { formatMoney } from "./format";
import type { CatalogEntry, Currency, FxRate, Goal, RankedEntry } from "./types";

export function latestRates(rates: FxRate[]): Map<string, FxRate> {
  const map = new Map<string, FxRate>();
  const ordered = [...rates].sort((a, b) => a.asOf.localeCompare(b.asOf));
  for (const rate of ordered) {
    if (rate.usdPerUnit > 0) map.set(rate.currency, rate);
  }
  return map;
}

export function shiftIsoDate(iso: string, days: number): string {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  const utc = new Date(Date.UTC(year || 1970, (month || 1) - 1, day || 1));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

function derived(proteinGrams: number, kcal: number | null, priceUsd: number) {
  if (kcal == null || kcal <= 0 || priceUsd <= 0) {
    return { proteinPer100kcal: null, kcalPerUsd: null };
  }
  return {
    proteinPer100kcal: (proteinGrams / kcal) * 100,
    kcalPerUsd: kcal / priceUsd,
  };
}

export function rankEntries(entries: CatalogEntry[], rates: FxRate[], asOf?: string): RankedEntry[] {
  const fx = latestRates(rates);
  const ranked: RankedEntry[] = [];

  for (const entry of entries) {
    const prices = [...entry.prices].sort((a, b) => a.checkedOn.localeCompare(b.checkedOn));
    const eligible = asOf ? prices.filter((price) => price.checkedOn <= asOf) : prices;
    const latest = eligible[eligible.length - 1];
    if (!latest || latest.priceLocal <= 0 || entry.proteinGrams <= 0) continue;
    const rate = fx.get(latest.currency);
    if (!rate) continue;
    const priceUsd = latest.priceLocal * rate.usdPerUnit;
    if (priceUsd <= 0) continue;
    const macros = derived(entry.proteinGrams, entry.kcal, priceUsd);
    ranked.push({
      slug: entry.slug,
      name: entry.name,
      store: entry.store,
      country: entry.country,
      category: entry.category,
      packageLabel: entry.packageLabel,
      packageGrams: entry.packageGrams,
      proteinGrams: entry.proteinGrams,
      kcal: entry.kcal,
      currency: latest.currency,
      priceLocal: latest.priceLocal,
      priceUsd,
      proteinPerUsd: entry.proteinGrams / priceUsd,
      proteinPer100kcal: macros.proteinPer100kcal,
      kcalPerUsd: macros.kcalPerUsd,
      lastChecked: latest.checkedOn,
      sourceUrl: latest.sourceUrl,
      barcode: entry.barcode ?? null,
      servingSizeG: entry.servingSizeG ?? null,
      servingsPerPack: entry.servingsPerPack ?? null,
      notes: entry.notes,
      prices,
    });
  }

  ranked.sort((a, b) => b.proteinPerUsd - a.proteinPerUsd || a.name.localeCompare(b.name));
  return ranked;
}

export type Movement = {
  rankDelta: number;
  priceDeltaUsd: number;
  priceDeltaLocal: number;
  currency: Currency;
};

export type BiggestDrop = {
  slug: string;
  name: string;
  store: string;
  priceDeltaUsd: number;
  priceDeltaLocal: number;
  currency: Currency;
};

/** Rank and USD price versus the price that was already checked 7 days before `today`. */
export function weeklyMovement(
  current: RankedEntry[],
  rates: FxRate[],
  today: string,
): { bySlug: Record<string, Movement>; biggestDrop: BiggestDrop | null } {
  const priorDate = shiftIsoDate(today, -7);
  const priorRanked = rankEntries(
    current.map((entry) => ({
      ...entry,
      currency: entry.currency,
      prices: entry.prices,
    })),
    rates,
    priorDate,
  );
  const priorRank = new Map(
    priorRanked.map((entry, index) => [entry.slug, { rank: index + 1, priceUsd: entry.priceUsd, priceLocal: entry.priceLocal }]),
  );
  const bySlug: Record<string, Movement> = {};
  let biggestDrop: BiggestDrop | null = null;

  current.forEach((entry, index) => {
    const prior = priorRank.get(entry.slug);
    if (!prior) return;
    const movement = {
      rankDelta: prior.rank - (index + 1),
      priceDeltaUsd: entry.priceUsd - prior.priceUsd,
      priceDeltaLocal: entry.priceLocal - prior.priceLocal,
      currency: entry.currency,
    };
    if (movement.rankDelta === 0 && Math.abs(movement.priceDeltaUsd) < 0.005) return;
    bySlug[entry.slug] = movement;
    if (movement.priceDeltaUsd < -0.005 && (!biggestDrop || movement.priceDeltaUsd < biggestDrop.priceDeltaUsd)) {
      biggestDrop = {
        slug: entry.slug,
        name: entry.name,
        store: entry.store,
        priceDeltaUsd: movement.priceDeltaUsd,
        priceDeltaLocal: movement.priceDeltaLocal,
        currency: entry.currency,
      };
    }
  });

  return { bySlug, biggestDrop };
}

export function formatMovement(movement: Movement): string {
  const rank =
    movement.rankDelta > 0 ? `▲${movement.rankDelta}` : movement.rankDelta < 0 ? `▼${Math.abs(movement.rankDelta)}` : "";
  const sign = movement.priceDeltaLocal < 0 ? "−" : "+";
  const price = `${sign}${formatMoney(Math.abs(movement.priceDeltaLocal), movement.currency)}`;
  return rank ? `${rank} · ${price}` : price;
}

export function normalize(value: number, min: number, max: number): number {
  if (max === min) return 1;
  return (value - min) / (max - min);
}

export function applyGoal(
  rows: RankedEntry[],
  goal: Goal,
  sort: string,
): { rows: RankedEntry[]; hiddenForMissingKcal: number } {
  const sortable = [...rows];
  if (goal === "all" && sort !== "lean" && sort !== "kcalPerUsd") {
    sortRows(sortable, sort);
    return { rows: sortable, hiddenForMissingKcal: 0 };
  }

  const withKcal = sortable.filter((row) => row.kcal != null && row.kcal > 0 && row.proteinPer100kcal != null && row.kcalPerUsd != null);
  const hiddenForMissingKcal = sortable.length - withKcal.length;

  if (goal === "cut") {
    const cutting = withKcal.filter((row) => (row.proteinPer100kcal ?? 0) >= 10);
    if (sort === "lean") cutting.sort((a, b) => (b.proteinPer100kcal ?? 0) - (a.proteinPer100kcal ?? 0));
    else if (sort === "kcalPerUsd") cutting.sort((a, b) => (b.kcalPerUsd ?? 0) - (a.kcalPerUsd ?? 0));
    else if (sort === "price" || sort === "protein" || sort === "name") sortRows(cutting, sort);
    else cutting.sort((a, b) => b.proteinPerUsd - a.proteinPerUsd || (b.proteinPer100kcal ?? 0) - (a.proteinPer100kcal ?? 0));
    return { rows: cutting, hiddenForMissingKcal };
  }

  if (sort === "lean") {
    withKcal.sort((a, b) => (b.proteinPer100kcal ?? 0) - (a.proteinPer100kcal ?? 0));
    return { rows: withKcal, hiddenForMissingKcal };
  }
  if (sort === "kcalPerUsd") {
    withKcal.sort((a, b) => (b.kcalPerUsd ?? 0) - (a.kcalPerUsd ?? 0));
    return { rows: withKcal, hiddenForMissingKcal };
  }
  if (sort === "price" || sort === "protein" || sort === "name") {
    sortRows(withKcal, sort);
    return { rows: withKcal, hiddenForMissingKcal };
  }

  const proteinValues = withKcal.map((row) => row.proteinPerUsd);
  const kcalValues = withKcal.map((row) => row.kcalPerUsd ?? 0);
  const proteinMin = Math.min(...proteinValues);
  const proteinMax = Math.max(...proteinValues);
  const kcalMin = Math.min(...kcalValues);
  const kcalMax = Math.max(...kcalValues);
  withKcal.sort((a, b) => {
    const score = (row: RankedEntry) =>
      (normalize(row.proteinPerUsd, proteinMin, proteinMax) + normalize(row.kcalPerUsd ?? 0, kcalMin, kcalMax)) / 2;
    return score(b) - score(a) || b.proteinPerUsd - a.proteinPerUsd;
  });
  return { rows: withKcal, hiddenForMissingKcal };
}

function sortRows(rows: RankedEntry[], sort: string) {
  if (sort === "price") rows.sort((a, b) => a.priceUsd - b.priceUsd);
  else if (sort === "protein") rows.sort((a, b) => b.proteinGrams - a.proteinGrams);
  else if (sort === "name") rows.sort((a, b) => a.name.localeCompare(b.name));
  else rows.sort((a, b) => b.proteinPerUsd - a.proteinPerUsd);
}

export function fxAsOf(rates: FxRate[]): string {
  return rates.reduce((latest, rate) => (rate.asOf > latest ? rate.asOf : latest), rates[0]?.asOf ?? "");
}

