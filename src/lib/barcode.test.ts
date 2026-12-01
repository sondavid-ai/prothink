import assert from "node:assert/strict";
import test from "node:test";
import { mapOffProduct, normalizeBarcode, packageKcal, packageProtein } from "./barcode";

test("barcode digits are kept only for the formats we scan", () => {
  assert.equal(normalizeBarcode("480 0016 012012"), "4800016012012");
  assert.equal(normalizeBarcode("12345"), null);
  assert.equal(normalizeBarcode("abc"), null);
});

test("an Open Food Facts product keeps only the nutrition it actually has", () => {
  const product = mapOffProduct("4800016012012", {
    product_name: "Century Tuna Flakes in Oil",
    brands: "Century",
    quantity: "180 g",
    serving_size: "56 g",
    nutriments: { proteins_100g: 12.5, "energy-kcal_100g": 180 },
    image_front_small_url: "https://images.openfoodfacts.org/example.jpg",
  });
  assert.equal(product?.name, "Century Tuna Flakes in Oil");
  assert.equal(product?.brand, "Century");
  assert.equal(product?.packageGrams, 180);
  assert.equal(product?.proteinPer100, 12.5);
  assert.equal(packageProtein(product!), 22.5);
  assert.equal(packageKcal(product!), 324);
  assert.equal(product?.proteinPerServing, null);
  assert.equal(product?.servingSizeG, 56);
  assert.equal(packageKcal({ ...product!, kcalPer100: 106.272193389784 }), null);
});

test("a product record with no name is not treated as a match", () => {
  assert.equal(mapOffProduct("0000000000000", { nutriments: { proteins_100g: 10 } }), null);
});
