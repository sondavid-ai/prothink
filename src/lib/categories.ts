import { CATEGORIES, type Category, type RankedEntry } from "./types";

const RULES: { category: Category; words: string[] }[] = [
  { category: "snacks", words: ["snack", "protein-bar", "cereal-bar", "energy-bar", "candy-bar", "biscuit", "crisp"] },
  { category: "fish", words: ["fish", "seafood", "tuna", "sardine", "salmon", "shellfish", "crustacean"] },
  { category: "meat", words: ["meat", "poultry", "chicken", "beef", "pork", "ham", "turkey"] },
  { category: "eggs-dairy", words: ["egg", "dairy", "milk", "yogurt", "yoghurt", "cheese"] },
  { category: "plant", words: ["legume", "bean", "lentil", "tofu", "soy", "nut", "peanut"] },
  { category: "drinks", words: ["beverage", "drink", "protein-powder", "whey", "shake", "supplement"] },
];

/** Best ProTh!nk category for an Open Food Facts category list. Null when nothing matches. */
export function categoryFromOff(tags: readonly string[] | undefined, extra = ""): Category | null {
  const haystack = [...(tags ?? []), extra]
    .join(" ")
    .toLowerCase()
    .replaceAll("_", "-");
  if (!haystack.trim()) return null;
  for (const rule of RULES) {
    if (rule.words.some((word) => haystack.includes(word))) return rule.category;
  }
  return null;
}

/** First food of each category, in the order the list is already ranked. */
export function topByCategory(entries: readonly RankedEntry[]): { category: Category; entry: RankedEntry }[] {
  const picks: { category: Category; entry: RankedEntry }[] = [];
  for (const category of CATEGORIES) {
    if (category === "other") continue;
    const entry = entries.find((item) => item.category === category);
    if (entry) picks.push({ category, entry });
  }
  return picks;
}
