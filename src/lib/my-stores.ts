import type { Country } from "./types";

export const MY_STORES_EVENT = "prothink-my-stores";

export function myStoresKey(country: Country): string {
  return `prothink-my-stores:${country}`;
}

export function parseMyStores(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string" && item.length > 0 && item.length <= 80);
  } catch {
    return [];
  }
}

export function writeMyStores(country: Country, stores: string[]) {
  const unique = [...new Set(stores)];
  localStorage.setItem(myStoresKey(country), JSON.stringify(unique));
  window.dispatchEvent(new CustomEvent(MY_STORES_EVENT, { detail: { country, stores: unique } }));
}

export function recordStoreChoices(country: Country, stores: string[]) {
  if (stores.length === 0) return;
  void fetch("/api/store-choices", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ country, stores }),
  });
}
