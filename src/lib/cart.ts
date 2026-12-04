import type { Country, RankedEntry, Sponsor } from "./types";

export type CartLine = {
  entry: RankedEntry;
  quantity: number;
};

export type ProteinCart = {
  lines: CartLine[];
  spent: number;
  proteinGrams: number;
  budget: number;
};

/** A starting weekly shop in each country's own money. Not a price we checked. */
export const DEFAULT_BUDGET: Record<Country, number> = {
  US: 20,
  UK: 15,
  CA: 25,
  PH: 500,
};

const MAX_PER_FOOD = 3;

/** Fill a local-currency budget with the highest protein-per-dollar packs that fit, up to three of each. */
export function buildProteinCart(foods: RankedEntry[], budgetLocal: number): ProteinCart {
  const budget = Number.isFinite(budgetLocal) && budgetLocal > 0 ? budgetLocal : 0;
  const ranked = [...foods].sort((a, b) => b.proteinPerUsd - a.proteinPerUsd || a.priceLocal - b.priceLocal);
  const quantities = new Map<string, number>();
  let spent = 0;

  let added = true;
  while (added) {
    added = false;
    for (const entry of ranked) {
      const owned = quantities.get(entry.slug) ?? 0;
      if (owned >= MAX_PER_FOOD) continue;
      if (entry.priceLocal <= 0 || spent + entry.priceLocal > budget + 0.001) continue;
      quantities.set(entry.slug, owned + 1);
      spent += entry.priceLocal;
      added = true;
      break;
    }
  }

  const lines: CartLine[] = ranked
    .filter((entry) => quantities.has(entry.slug))
    .map((entry) => ({ entry, quantity: quantities.get(entry.slug) ?? 0 }));
  const proteinGrams = lines.reduce((sum, line) => sum + line.entry.proteinGrams * line.quantity, 0);
  return { lines, spent, proteinGrams, budget };
}

export function cartPresentedBy(sponsor: Sponsor | null): string | null {
  if (!sponsor?.active) return null;
  return sponsor.name;
}
