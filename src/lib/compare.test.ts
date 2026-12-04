import assert from "node:assert/strict";
import test from "node:test";
import { describeWinner, pairParam, resolvePair, suggestMatchups } from "./compare";
import type { RankedEntry } from "./types";

test("a comparison path sorts the two slugs", () => {
  assert.equal(pairParam("b-food", "a-food"), "a-food-vs-b-food");
  assert.deepEqual(resolvePair("a-food-vs-b-food", ["b-food", "a-food"]), ["a-food", "b-food"]);
  assert.equal(resolvePair("missing-vs-a-food", ["a-food", "b-food"]), null);
});

test("the winner line uses the country's unit and does not invent a tie", () => {
  assert.equal(describeWinner("Eggs", 20, "Tuna", 12, "$1"), "Eggs wins by 8.0 g per $1");
  assert.equal(describeWinner("Eggs", 20, "Tuna", 20, "£1"), "Tie on protein per £1.");
});

test("suggested matchups stay in the same country and prefer a close score", () => {
  const food = { slug: "home", country: "PH", proteinPerUsd: 10, name: "Home" } as RankedEntry;
  const pool = [
    food,
    { slug: "far", country: "PH", proteinPerUsd: 40, name: "Far" },
    { slug: "near", country: "PH", proteinPerUsd: 11, name: "Near" },
    { slug: "other-country", country: "US", proteinPerUsd: 10.1, name: "US" },
  ] as RankedEntry[];
  assert.deepEqual(
    suggestMatchups(food, pool, 2).map((entry) => entry.slug),
    ["near", "far"],
  );
});
