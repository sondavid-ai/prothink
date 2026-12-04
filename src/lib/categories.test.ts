import assert from "node:assert/strict";
import test from "node:test";
import { categoryFromOff } from "./categories";

test("an Open Food Facts category list picks one ProTh!nk category", () => {
  assert.equal(categoryFromOff(["en:canned-fishes", "en:tuna"]), "fish");
  assert.equal(categoryFromOff(["en:yogurts", "en:dairies"]), "eggs-dairy");
  assert.equal(categoryFromOff(["en:protein-bars", "en:snacks"]), "snacks");
  assert.equal(categoryFromOff(["en:protein-powders", "en:dietary-supplements"]), "drinks");
  assert.equal(categoryFromOff(["en:tofu", "en:plant-based-foods"]), "plant");
  assert.equal(categoryFromOff(["en:chickens", "en:poultries"]), "meat");
  assert.equal(categoryFromOff(["en:unknown-aisle"]), null);
  assert.equal(categoryFromOff(undefined), null);
});
