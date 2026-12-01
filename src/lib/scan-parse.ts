import type { Currency } from "./types";

export type Confidence = "high" | "low";

export type Parsed<T> = { value: T | null; confidence: Confidence };

export type ShelfParse = {
  name: Parsed<string>;
  price: Parsed<number>;
  currency: Parsed<Currency>;
  packageLabel: Parsed<string>;
  packageGrams: Parsed<number>;
  proteinPerServing: Parsed<number>;
  proteinPer100: Parsed<number>;
  servings: Parsed<number>;
  proteinGrams: Parsed<number>;
  kcal: Parsed<number>;
  note: string;
};

export type OffFacts = {
  name?: string | null;
  proteinPer100?: number | null;
  proteinPerServing?: number | null;
  kcalPer100?: number | null;
  kcalPerServing?: number | null;
  grams?: number | null;
};

const empty = <T>(confidence: Confidence = "low"): Parsed<T> => ({ value: null, confidence });

function numberFrom(raw: string): number {
  return Number(raw.replace(",", "."));
}

function field<T>(value: T | null, confidence: Confidence): Parsed<T> {
  return { value, confidence: value == null ? "low" : confidence };
}

export function parseShelfText(priceText: string, labelText = ""): ShelfParse {
  const text = `${priceText}\n${labelText}`;
  const money = findMoney(priceText || text);
  const pack = findPack(text);
  const protein = findProtein(text);
  const servings = findServings(text);
  const kcal = findKcal(text, servings.value, pack.grams.value);
  const proteinGrams = packProtein(protein, servings, pack.grams);

  return {
    name: findName(priceText, labelText),
    price: money.price,
    currency: money.currency,
    packageLabel: pack.label,
    packageGrams: pack.grams,
    proteinPerServing: protein.perServing,
    proteinPer100: protein.per100,
    servings,
    proteinGrams,
    kcal,
    note: "",
  };
}

export function applyOffFacts(parsed: ShelfParse, facts: OffFacts): ShelfParse {
  const next: ShelfParse = { ...parsed, note: parsed.note };
  if (!next.name.value && facts.name) next.name = field(facts.name, "low");
  if (!next.proteinPer100.value && facts.proteinPer100) next.proteinPer100 = field(facts.proteinPer100, "low");
  if (!next.proteinPerServing.value && facts.proteinPerServing) next.proteinPerServing = field(facts.proteinPerServing, "low");
  if (!next.packageGrams.value && facts.grams) next.packageGrams = field(facts.grams, "low");
  if (!next.proteinGrams.value) {
    const computed = packProtein(
      { perServing: next.proteinPerServing, per100: next.proteinPer100 },
      next.servings,
      next.packageGrams,
    );
    if (computed.value) next.proteinGrams = { ...computed, confidence: "low" };
  }
  if (!next.kcal.value) {
    const computed = findKcalFromFacts(facts, next.servings.value, next.packageGrams.value);
    if (computed) next.kcal = field(computed, "low");
  }
  if (facts.name || facts.proteinPer100 || facts.kcalPer100) {
    next.note = "Some blank fields were filled from the Open Food Facts barcode record. Check them.";
  }
  return next;
}

function findMoney(text: string): { price: Parsed<number>; currency: Parsed<Currency> } {
  const patterns: { currency: Currency; re: RegExp }[] = [
    { currency: "PHP", re: /(?:₱|PHP)\s*(\d{1,6}(?:[.,]\d{1,2})?)/gi },
    { currency: "GBP", re: /(?:£|GBP)\s*(\d{1,6}(?:[.,]\d{1,2})?)/gi },
    { currency: "CAD", re: /CA\$\s*(\d{1,6}(?:[.,]\d{1,2})?)/gi },
    { currency: "USD", re: /(?:USD|US\$)\s*(\d{1,6}(?:[.,]\d{1,2})?)/gi },
    { currency: "USD", re: /\$\s*(\d{1,6}(?:[.,]\d{1,2})?)/g },
  ];
  const hits: { currency: Currency; price: number }[] = [];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern.re)) {
      const price = numberFrom(match[1] || "");
      if (price > 0) hits.push({ currency: pattern.currency, price });
    }
    if (hits.length > 0 && pattern.currency !== "USD") break;
    if (hits.some((hit) => hit.currency !== "USD")) break;
  }
  const uniqueCurrencies = new Set(hits.map((hit) => hit.currency));
  const confidence: Confidence = hits.length === 1 && uniqueCurrencies.size === 1 ? "high" : "low";
  const first = hits[0];
  return {
    price: field(first?.price ?? null, confidence),
    currency: field(first?.currency ?? null, confidence),
  };
}

function findPack(text: string): { label: Parsed<string>; grams: Parsed<number> } {
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|oz|lb|ct|count)\b/i);
  if (!match) return { label: empty(), grams: empty() };
  const amount = numberFrom(match[1] || "");
  const unit = (match[2] || "").toLowerCase();
  const label = `${amount} ${unit === "count" ? "ct" : unit}`;
  let grams: number | null = null;
  if (unit === "kg") grams = amount * 1000;
  else if (unit === "g") grams = amount;
  else if (unit === "lb") grams = amount * 453.592;
  else if (unit === "oz") grams = amount * 28.3495;
  const confidence: Confidence = unit === "g" || unit === "kg" ? "high" : "low";
  return { label: field(label, "high"), grams: field(grams, grams == null ? "low" : confidence) };
}

function findProtein(text: string): { perServing: Parsed<number>; per100: Parsed<number> } {
  const per100 = text.match(/protein[^\n]{0,40}?(\d+(?:[.,]\d+)?)\s*g[^\n]{0,24}per\s*100/i);
  const perServing = text.match(/protein[^\n]{0,40}?(\d+(?:[.,]\d+)?)\s*g[^\n]{0,24}per\s*serving/i);
  const bare = text.match(/protein\s*[:\s]*(\d+(?:[.,]\d+)?)\s*g/i);
  const servingAmount = perServing?.[1] || (!per100 && bare && /serving/i.test(text) ? bare[1] : null);
  return {
    per100: field(per100 ? numberFrom(per100[1] || "") : null, "high"),
    perServing: field(servingAmount ? numberFrom(servingAmount) : null, perServing || (bare && /serving/i.test(text)) ? "high" : "low"),
  };
}

function findServings(text: string): Parsed<number> {
  const match = text.match(/servings?(?:\s*per\s*container)?\s*[:\s]*(\d+)/i) || text.match(/(\d+)\s*servings?\b/i);
  return field(match ? Number(match[1]) : null, match ? "high" : "low");
}

function packProtein(
  protein: { perServing: Parsed<number>; per100: Parsed<number> },
  servings: Parsed<number>,
  grams: Parsed<number>,
): Parsed<number> {
  if (protein.per100.value && grams.value) {
    return field(round((protein.per100.value * grams.value) / 100), protein.per100.confidence === "high" && grams.confidence === "high" ? "high" : "low");
  }
  if (protein.perServing.value && servings.value) {
    return field(round(protein.perServing.value * servings.value), protein.perServing.confidence === "high" && servings.confidence === "high" ? "high" : "low");
  }
  if (protein.perServing.value) return field(protein.perServing.value, "low");
  return empty();
}

function findKcal(text: string, servings: number | null, grams: number | null): Parsed<number> {
  const per100 = text.match(/(?:calories|kcal|energy)[^\n]{0,20}?(\d+(?:[.,]\d+)?)[^\n]{0,20}per\s*100/i);
  const perServing = text.match(/(?:calories|kcal|energy)\s*[:\s]*(\d+(?:[.,]\d+)?)/i);
  if (per100 && grams) return field(round((numberFrom(per100[1] || "") * grams) / 100), "high");
  if (perServing && servings && /serving/i.test(text)) return field(round(numberFrom(perServing[1] || "") * servings), "high");
  if (perServing) return field(numberFrom(perServing[1] || ""), "low");
  return empty();
}

function findKcalFromFacts(facts: OffFacts, servings: number | null, grams: number | null): number | null {
  if (facts.kcalPer100 && grams) return round((facts.kcalPer100 * grams) / 100);
  if (facts.kcalPerServing && servings) return round(facts.kcalPerServing * servings);
  return null;
}

function findName(priceText: string, labelText: string): Parsed<string> {
  const skip = /protein|calorie|kcal|energy|serving|nutrition|₱|£|\$|PHP|GBP|USD/i;
  const lines = `${priceText}\n${labelText}`
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => /[A-Za-z]{3}/.test(line) && !skip.test(line));
  const name = lines[0]?.slice(0, 160) || null;
  return field(name, name ? "high" : "low");
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
