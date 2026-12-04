import assert from "node:assert/strict";
import test from "node:test";
import { parseShelfText } from "./scan-parse";

test("a Philippines price tag fills pesos and the pack grams", () => {
  const parsed = parseShelfText("Century Tuna Flakes in Oil\n₱48.25\n180 g");
  assert.equal(parsed.name.value, "Century Tuna Flakes in Oil");
  assert.equal(parsed.currency.value, "PHP");
  assert.equal(parsed.price.value, 48.25);
  assert.equal(parsed.price.confidence, "high");
  assert.equal(parsed.packageGrams.value, 180);
});

test("a US tag multiplies protein and calories by the serving count", () => {
  const parsed = parseShelfText(`
Great Value Large Eggs
$5.89
12 ct
Nutrition Facts
Serving size 1 egg
Servings per container 12
Calories 70
Protein 6g
`);
  assert.equal(parsed.currency.value, "USD");
  assert.equal(parsed.price.value, 5.89);
  assert.equal(parsed.servings.value, 12);
  assert.equal(parsed.proteinGrams.value, 72);
  assert.equal(parsed.kcal.value, 840);
  assert.equal(parsed.proteinGrams.confidence, "high");
});

test("a UK tag uses the per-100g panel and the kilogram pack", () => {
  const parsed = parseShelfText(`
Tesco British Chicken Breast
£4.24
1 kg
Protein 25.9g per 100g
Energy 115 kcal per 100g
`);
  assert.equal(parsed.currency.value, "GBP");
  assert.equal(parsed.price.value, 4.24);
  assert.equal(parsed.packageGrams.value, 1000);
  assert.equal(parsed.proteinGrams.value, 259);
  assert.equal(parsed.kcal.value, 1150);
});

test("two dollar amounts are kept but marked low confidence", () => {
  const parsed = parseShelfText("Store brand yogurt\n$1.00\nwas $2.50");
  assert.equal(parsed.currency.value, "USD");
  assert.equal(parsed.price.confidence, "low");
});
