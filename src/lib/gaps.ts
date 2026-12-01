import type { Country } from "./types";

/** Chains the board is trying to cover. A name is skipped once any alias is already seeded. */
export const ASK_STORES: Record<Country, string[]> = {
  PH: ["SM Markets", "Puregold", "Robinsons", "Landers"],
  CA: ["No Frills", "Walmart.ca", "Loblaws", "Real Canadian Superstore"],
  US: ["Walmart", "Costco", "Aldi", "Target"],
  UK: [],
};

const ALIASES: Record<Country, Record<string, string[]>> = {
  PH: { Robinsons: ["ShopMetro", "Robinsons"] },
  CA: { "Walmart.ca": ["Walmart"] },
  US: {},
  UK: {},
};

export function missingStores(country: Country, present: readonly string[]): string[] {
  const have = new Set(present);
  return ASK_STORES[country].filter((name) => {
    const aliases = ALIASES[country][name] ?? [name];
    return !aliases.some((alias) => have.has(alias));
  });
}
