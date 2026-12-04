import assert from "node:assert/strict";
import test from "node:test";
import { proteinPerServing, servingsCaption, servingsPerPack } from "./servings";

test("servings per pack is the pack weight divided by the serving size", () => {
  assert.equal(servingsPerPack(180, 56), 3.2);
  assert.equal(servingsPerPack(155, null), null);
  assert.equal(servingsPerPack(null, 56), null);
});

test("protein per serving uses the per-100g figure and the serving size", () => {
  const each = proteinPerServing({ proteinGrams: 22.5, packageGrams: 180, servingSizeG: 56 });
  assert.equal(each, 7);
  assert.equal(proteinPerServing({ proteinGrams: 22.5, packageGrams: 180, servingSizeG: null }), null);
});

test("the servings line stays hidden when nothing was checked", () => {
  assert.equal(servingsCaption({ proteinGrams: 22.5, packageGrams: 180, servingSizeG: null, servingsPerPack: null }), null);
  assert.equal(
    servingsCaption({ proteinGrams: 22.5, packageGrams: 180, servingSizeG: 56, servingsPerPack: 3.2 }),
    "About 3.2 servings · 7 g protein each",
  );
});
