import { COUNTRIES, type Country } from "./types";

export const COUNTRY_COOKIE = "prothink-country";
export const STORE_COOKIE = "prothink-store";
export const LOCATION_EVENT = "prothink-location";

const YEAR_SECONDS = 60 * 60 * 24 * 365;

export function asCountry(value: string | null | undefined): Country | null {
  if (value === "US" || value === "UK" || value === "CA" || value === "PH") return value;
  return null;
}

/** GB from the Vercel header is the UK. Anything else we do not rank falls back to the US. */
export function countryFromIp(code: string | null | undefined): Country {
  if (code === "US" || code === "CA" || code === "PH") return code;
  if (code === "GB" || code === "UK") return "UK";
  return "US";
}

export function resolveCountry(input: {
  param?: string | null;
  cookie?: string | null;
  ip?: string | null;
}): Country {
  return asCountry(input.param) ?? asCountry(input.cookie) ?? countryFromIp(input.ip);
}

/** A store counts only when that chain exists in the chosen country's checked list. */
export function resolveStore(input: {
  param?: string | null;
  cookie?: string | null;
  available: readonly string[];
}): string {
  const param = input.param?.trim() ?? "";
  if (input.param != null) return input.available.includes(param) ? param : "";
  const cookie = input.cookie?.trim() ?? "";
  return input.available.includes(cookie) ? cookie : "";
}

export function storesByCountry(entries: { country: Country; store: string }[]): Record<Country, string[]> {
  const grouped: Record<Country, string[]> = { US: [], UK: [], CA: [], PH: [] };
  for (const entry of entries) {
    const list = grouped[entry.country];
    if (list && !list.includes(entry.store)) list.push(entry.store);
  }
  for (const country of COUNTRIES) grouped[country].sort((a, b) => a.localeCompare(b));
  return grouped;
}

export type LocationChoice = { country: Country; store: string };

export function writeLocation(country: Country, store: string) {
  document.cookie = `${COUNTRY_COOKIE}=${country}; Path=/; Max-Age=${YEAR_SECONDS}; SameSite=Lax`;
  if (store) {
    document.cookie = `${STORE_COOKIE}=${encodeURIComponent(store)}; Path=/; Max-Age=${YEAR_SECONDS}; SameSite=Lax`;
    localStorage.setItem(STORE_COOKIE, store);
  } else {
    document.cookie = `${STORE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
    localStorage.removeItem(STORE_COOKIE);
  }
  localStorage.setItem(COUNTRY_COOKIE, country);
  const params = new URLSearchParams(window.location.search);
  params.set("country", country);
  if (store) params.set("store", store);
  else params.delete("store");
  const query = params.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  window.dispatchEvent(new CustomEvent<LocationChoice>(LOCATION_EVENT, { detail: { country, store } }));
}
