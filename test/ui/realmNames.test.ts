// Where the names on the map of an act stand, so that they cover no sign and are not cut off.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fromOffset } from "../../src/core/hex.ts";
import { edgeOf, sideOf } from "../../src/ui/campaign/realm/realmNames.ts";

const on = (column: number, row: number) => fromOffset(column, row);

test("a name stands above its sign, unless something else is there or the map ends", () => {
  assert.equal(sideOf(on(4, 4), [on(4, 4), on(6, 3), on(4, 5)]), "above");
  assert.equal(sideOf(on(4, 4), [on(3, 3)]), "under");
  assert.equal(sideOf(on(4, 4), [on(4, 3)]), "under");
  assert.equal(sideOf(on(4, 0), []), "under");
});

test("a name does not stick out at the sides", () => {
  assert.equal(edgeOf(on(0, 3), 13), " first");
  assert.equal(edgeOf(on(12, 3), 13), " last");
  assert.equal(edgeOf(on(12, 4), 13), "");
  assert.equal(edgeOf(on(5, 3), 13), "");
});
