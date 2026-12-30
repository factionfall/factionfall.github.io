import assert from "node:assert/strict";
import { test } from "node:test";
import { numbersOf, weigh } from "../../scripts/lib/weight.mjs";

test("entries of a source map are read, negative and large numbers too", () => {
  assert.deepEqual(numbersOf("AAAA"), [0, 0, 0, 0]);
  assert.deepEqual(numbersOf("IADgB"), [4, 0, -1, 16]);
});

test("every module gets what lies between its entries", () => {
  // "one" from the first module, "three" from the second, then a line of the first again
  const parts = weigh("onethree\none", { sources: ["../a.ts", "b.ts"], mappings: "AAAA,GCAA;ADAA" });
  assert.deepEqual(Object.fromEntries(parts.map(({ path, bytes }) => [path, bytes])), {
    "a.ts": 7,
    "b.ts": 6,
  });
});
