import { formatGrams } from "./format";

/** Whole-pack weight divided by a known serving size, to one decimal. */
export function servingsPerPack(packageGrams: number | null, servingSizeG: number | null): number | null {
  if (!packageGrams || !servingSizeG || packageGrams <= 0 || servingSizeG <= 0) return null;
  const count = packageGrams / servingSizeG;
  if (!Number.isFinite(count) || count <= 0) return null;
  return Math.round(count * 10) / 10;
}

/**
 * "About 5 servings · 12 g protein each".
 * Protein per serving is protein per 100 g times the serving size, divided by 100.
 * Missing pieces stay off the line.
 */
export function servingsCaption(input: {
  proteinGrams: number;
  packageGrams: number | null;
  servingSizeG: number | null;
  servingsPerPack: number | null;
}): string | null {
  const count = input.servingsPerPack && input.servingsPerPack > 0 ? input.servingsPerPack : null;
  const each = proteinPerServing(input);
  if (!count && each == null) return null;
  const countText = count ? `About ${formatCount(count)} ${count === 1 ? "serving" : "servings"}` : null;
  const eachText = each == null ? null : `${formatGrams(each)} g protein each`;
  return [countText, eachText].filter(Boolean).join(" · ");
}

export function proteinPerServing(input: {
  proteinGrams: number;
  packageGrams: number | null;
  servingSizeG: number | null;
}): number | null {
  if (!input.servingSizeG || input.servingSizeG <= 0) return null;
  if (!input.packageGrams || input.packageGrams <= 0 || input.proteinGrams <= 0) return null;
  const per100 = (input.proteinGrams / input.packageGrams) * 100;
  const each = (per100 * input.servingSizeG) / 100;
  return Number.isFinite(each) && each > 0 ? each : null;
}

function formatCount(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
