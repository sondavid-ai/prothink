import assert from "node:assert/strict";
import test from "node:test";
import { unitLabel } from "./format";

test("each country quotes protein against its own unit", () => {
  assert.equal(unitLabel("USD"), "$1");
  assert.equal(unitLabel("GBP"), "£1");
  assert.equal(unitLabel("CAD"), "CA$1");
  assert.equal(unitLabel("PHP"), "₱50");
});
