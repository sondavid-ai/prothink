import type { CatalogEntry, FxRate, RankedEntry } from "./types";

export function latestRates(rates: FxRate[]): Map<string, FxRate> {
  const map = new Map<string, FxRate>();
  const ordered = [...rates].sort((a, b) => a.asOf.localeCompare(b.asOf));
  for (const rate of ordered) {
    if (rate.usdPerUnit > 0) map.set(rate.currency, rate);
  }
  return map;
}

export function rankEntries(entries: CatalogEntry[], rates: FxRate[]): RankedEntry[] {
  const fx = latestRates(rates);
  const ranked: RankedEntry[] = [];

  for (const entry of entries) {
    const prices = [...entry.prices].sort((a, b) => a.checkedOn.localeCompare(b.checkedOn));
    const latest = prices[prices.length - 1];
    if (!latest || latest.priceLocal <= 0 || entry.proteinGrams <= 0) continue;
    const rate = fx.get(latest.currency);
    if (!rate) continue;
    const priceUsd = latest.priceLocal * rate.usdPerUnit;
    if (priceUsd <= 0) continue;
    ranked.push({
      slug: entry.slug,
      name: entry.name,
      store: entry.store,
      country: entry.country,
      category: entry.category,
      packageLabel: entry.packageLabel,
      packageGrams: entry.packageGrams,
      proteinGrams: entry.proteinGrams,
      currency: latest.currency,
      priceLocal: latest.priceLocal,
      priceUsd,
      proteinPerUsd: entry.proteinGrams / priceUsd,
      lastChecked: latest.checkedOn,
      sourceUrl: latest.sourceUrl,
      notes: entry.notes,
      prices,
    });
  }

  ranked.sort((a, b) => b.proteinPerUsd - a.proteinPerUsd || a.name.localeCompare(b.name));
  return ranked;
}

export function fxAsOf(rates: FxRate[]): string {
  return rates.reduce((latest, rate) => (rate.asOf > latest ? rate.asOf : latest), rates[0]?.asOf ?? "");
}
