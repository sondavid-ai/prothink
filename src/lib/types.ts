export const COUNTRIES = ["US", "UK", "CA", "PH"] as const;
export type Country = (typeof COUNTRIES)[number];

export const CURRENCIES = ["USD", "GBP", "CAD", "PHP"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const CATEGORIES = [
  "poultry",
  "meat",
  "fish",
  "canned-fish",
  "eggs",
  "dairy",
  "legumes",
  "nuts",
  "soy",
  "supplements",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const COUNTRY_LABEL: Record<Country, string> = {
  US: "United States",
  UK: "United Kingdom",
  CA: "Canada",
  PH: "Philippines",
};

export const CATEGORY_LABEL: Record<Category, string> = {
  poultry: "Poultry",
  meat: "Meat",
  fish: "Fish",
  "canned-fish": "Canned fish",
  eggs: "Eggs",
  dairy: "Dairy",
  legumes: "Legumes",
  nuts: "Nuts",
  soy: "Soy",
  supplements: "Supplements",
};

export const USUAL_CURRENCY: Record<Country, Currency> = {
  US: "USD",
  UK: "GBP",
  CA: "CAD",
  PH: "PHP",
};

export type PricePoint = {
  priceLocal: number;
  currency: Currency;
  checkedOn: string;
  sourceUrl: string;
  note?: string;
};

export type CatalogEntry = {
  slug: string;
  name: string;
  store: string;
  country: Country;
  category: Category;
  packageLabel: string;
  packageGrams: number | null;
  proteinGrams: number;
  currency: Currency;
  prices: PricePoint[];
  notes: string;
};

export type FxRate = {
  currency: Currency;
  usdPerUnit: number;
  asOf: string;
  source: string;
};

export type RankedEntry = {
  slug: string;
  name: string;
  store: string;
  country: Country;
  category: Category;
  packageLabel: string;
  packageGrams: number | null;
  proteinGrams: number;
  currency: Currency;
  priceLocal: number;
  priceUsd: number;
  proteinPerUsd: number;
  lastChecked: string;
  sourceUrl: string;
  notes: string;
  prices: PricePoint[];
};

export type Sponsor = {
  slug: string;
  name: string;
  url: string;
  tagline: string;
  barText: string;
  newsletterLine: string;
  weekStart: string;
  active: boolean;
};

export type BoardSource = "database" | "seed";

export type PublicStats = {
  subscribers: number;
  monthlyPageviews: number;
  source: BoardSource;
};
