import type { Currency } from "./types";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split("-");
  const monthIndex = Number(month) - 1;
  if (!year || !day || monthIndex < 0 || monthIndex > 11) return iso;
  return `${Number(day)} ${MONTHS[monthIndex]} ${year}`;
}

export function formatMoney(amount: number, currency: Currency): string {
  const value = amount.toFixed(2);
  if (currency === "GBP") return `£${value}`;
  if (currency === "CAD") return `CA$${value}`;
  if (currency === "PHP") return `₱${value}`;
  return `$${value}`;
}

export function formatProteinPerUsd(value: number): string {
  const digits = value >= 100 ? 0 : 1;
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** The local amount scores are quoted against, so each country sees a native number. */
export const LOCAL_UNIT: Record<Currency, number> = { USD: 1, GBP: 1, CAD: 1, PHP: 50 };

type Priced = { priceUsd: number; priceLocal: number; currency: Currency };

/** Converts a per-US-dollar value (g/$1, kcal/$1) into per-local-unit (g/£1, g/₱50…). */
export function perLocal(valuePerUsd: number, entry: Priced): number {
  return valuePerUsd * (entry.priceUsd / entry.priceLocal) * LOCAL_UNIT[entry.currency];
}

export function unitLabel(currency: Currency): string {
  const unit = LOCAL_UNIT[currency];
  if (currency === "GBP") return `£${unit}`;
  if (currency === "CAD") return `CA$${unit}`;
  if (currency === "PHP") return `₱${unit}`;
  return `$${unit}`;
}

export function formatGrams(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://getprothink.com").replace(
    /\/$/,
    "",
  );
}
