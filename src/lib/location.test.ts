import assert from "node:assert/strict";
import test from "node:test";
import { countryFromIp, resolveCountry, resolveStore } from "./location";

test("an unknown IP country falls back to the US, and GB is the UK", () => {
  assert.equal(countryFromIp("DE"), "US");
  assert.equal(countryFromIp(null), "US");
  assert.equal(countryFromIp("GB"), "UK");
  assert.equal(countryFromIp("PH"), "PH");
});

test("a shared country beats the saved choice, which beats the IP", () => {
  assert.equal(resolveCountry({ param: "CA", cookie: "US", ip: "PH" }), "CA");
  assert.equal(resolveCountry({ param: "all", cookie: "UK", ip: "PH" }), "UK");
  assert.equal(resolveCountry({ cookie: "PH", ip: "US" }), "PH");
  assert.equal(resolveCountry({ ip: "FR" }), "US");
});

test("a store is kept only when that chain is in the chosen country", () => {
  const available = ["SM Markets", "ShopMetro"];
  assert.equal(resolveStore({ param: "ShopMetro", cookie: "Walmart", available }), "ShopMetro");
  assert.equal(resolveStore({ param: "Walmart", cookie: "SM Markets", available }), "");
  assert.equal(resolveStore({ cookie: "SM Markets", available }), "SM Markets");
  assert.equal(resolveStore({ cookie: "Walmart", available }), "");
});
