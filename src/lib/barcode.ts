import type { Category } from "./types";
import { categoryFromOff } from "./categories";

export type BarcodeProduct = {
  code: string;
  name: string;
  brand: string | null;
  packageLabel: string | null;
  packageGrams: number | null;
  proteinPer100: number | null;
  proteinPerServing: number | null;
  servingLabel: string | null;
  /** Grams or millilitres in one serving, only when Open Food Facts states it. */
  servingSizeG: number | null;
  kcalPer100: number | null;
  kcalPerServing: number | null;
  image: string | null;
  sourceUrl: string;
  category: Category | null;
};

export type OffProduct = {
  product_name?: string;
  brands?: string;
  quantity?: string;
  product_quantity?: string | number;
  serving_size?: string;
  serving_quantity?: string | number;
  image_front_small_url?: string;
  image_front_url?: string;
  categories?: string;
  categories_tags?: string[];
  nutriments?: Record<string, number | string | undefined>;
};

export function normalizeBarcode(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (![6, 7, 8, 12, 13].includes(digits.length)) return null;
  return digits;
}

/** Map an Open Food Facts product. Missing nutrition stays null. */
export function mapOffProduct(code: string, product: OffProduct): BarcodeProduct | null {
  const name = clean(product.product_name);
  if (!name) return null;
  const nutriments = product.nutriments ?? {};
  const proteinPer100 = positive(nutriments.proteins_100g);
  const proteinPerServing = positive(nutriments.proteins_serving);
  const kcalPer100 = positive(nutriments["energy-kcal_100g"]);
  const kcalPerServing = positive(nutriments["energy-kcal_serving"]);
  const grams = gramsFrom(product.quantity) ?? gramsFrom(String(product.product_quantity ?? ""));
  const servingSizeG = servingSizeFromOff(product);
  return {
    code,
    name,
    brand: clean(product.brands),
    packageLabel: clean(product.quantity) ?? (grams ? `${grams} g` : null),
    packageGrams: grams,
    proteinPer100,
    proteinPerServing,
    servingLabel: clean(product.serving_size),
    servingSizeG,
    kcalPer100,
    kcalPerServing,
    image: clean(product.image_front_small_url) ?? clean(product.image_front_url),
    sourceUrl: `https://world.openfoodfacts.org/product/${code}`,
    category: categoryFromOff(product.categories_tags, product.categories),
  };
}

export function packageProtein(product: BarcodeProduct): number | null {
  if (product.proteinPer100 && product.packageGrams) {
    return round((product.proteinPer100 * product.packageGrams) / 100);
  }
  return null;
}

export function packageKcal(product: BarcodeProduct): number | null {
  if (product.kcalPer100 && product.packageGrams && isLabelNumber(product.kcalPer100)) {
    return round((product.kcalPer100 * product.packageGrams) / 100);
  }
  return null;
}

/** Open Food Facts often stores a kJ conversion with a long fraction. That is not a label figure. */
function isLabelNumber(value: number): boolean {
  return Math.abs(Math.round(value * 10) / 10 - value) < 0.001;
}

/** A serving size in g or ml. Ounces and pounds are left blank rather than converted. */
export function servingSizeFromOff(product: OffProduct): number | null {
  const label = (product.serving_size || "").trim().toLowerCase();
  if (/\b(oz|lb)\b/.test(label)) return null;
  const fromLabel = gramsFrom(product.serving_size);
  if (fromLabel) return fromLabel;
  const quantity = positive(product.serving_quantity);
  if (quantity && (label === "" || /\b(g|ml)\b/.test(label))) return quantity;
  return null;
}

function gramsFrom(quantity: string | undefined): number | null {
  if (!quantity) return null;
  const match = quantity.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b/i);
  if (!match) return null;
  const amount = Number(match[1]?.replace(",", "."));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const unit = match[2]?.toLowerCase();
  if (unit === "kg" || unit === "l") return round(amount * 1000);
  return round(amount);
}

function positive(value: number | string | undefined): number | null {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function clean(value: string | undefined): string | null {
  const text = value?.trim();
  return text ? text.slice(0, 160) : null;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
