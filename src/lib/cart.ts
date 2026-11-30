import type { RankedEntry, Sponsor } from "./types";

export type CartLine = {
  entry: RankedEntry;
  quantity: number;
};

export type ProteinCart = {
  lines: CartLine[];
  spentUsd: number;
  proteinGrams: number;
  budgetUsd: number;
};

const MAX_PER_FOOD = 3;

/** Fill a budget with the highest protein-per-dollar packs that fit, up to three of each. */
export function buildProteinCart(foods: RankedEntry[], budgetUsd: number): ProteinCart {
  const budget = Number.isFinite(budgetUsd) && budgetUsd > 0 ? budgetUsd : 0;
  const ranked = [...foods].sort((a, b) => b.proteinPerUsd - a.proteinPerUsd || a.priceUsd - b.priceUsd);
  const quantities = new Map<string, number>();
  let spent = 0;

  let added = true;
  while (added) {
    added = false;
    for (const entry of ranked) {
      const owned = quantities.get(entry.slug) ?? 0;
      if (owned >= MAX_PER_FOOD) continue;
      if (entry.priceUsd <= 0 || spent + entry.priceUsd > budget + 0.001) continue;
      quantities.set(entry.slug, owned + 1);
      spent += entry.priceUsd;
      added = true;
      break;
    }
  }

  const lines: CartLine[] = ranked
    .filter((entry) => quantities.has(entry.slug))
    .map((entry) => ({ entry, quantity: quantities.get(entry.slug) ?? 0 }));
  const proteinGrams = lines.reduce((sum, line) => sum + line.entry.proteinGrams * line.quantity, 0);
  return { lines, spentUsd: spent, proteinGrams, budgetUsd: budget };
}

export function cartPresentedBy(sponsor: Sponsor | null): string | null {
  if (!sponsor?.active) return null;
  return sponsor.name;
}
