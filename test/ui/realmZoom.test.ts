// How far the map of a campaign can be zoomed: always until all of it is seen.
import assert from "node:assert/strict";
import { test } from "node:test";
import { CLOSEST, furthest, zoomedBy } from "../../src/ui/campaign/realm/realmZoom.ts";

test("on a phone it goes back until the whole map fits, whichever side is short", () => {
  assert.equal(furthest({ width: 375, height: 400 }, { width: 750, height: 560 }), 0.5);
  assert.equal(furthest({ width: 700, height: 140 }, { width: 750, height: 560 }), 0.25);
});

test("where it fits anyway there is nothing further away", () => {
  assert.equal(furthest({ width: 900, height: 700 }, { width: 900, height: 560 }), 1);
});

test("it stops at both ends", () => {
  assert.equal(zoomedBy(1, 0.1, 0.5), 0.5);
  assert.equal(zoomedBy(2, 4, 0.5), CLOSEST);
  assert.equal(zoomedBy(1, 1.5, 0.5), 1.5);
});
