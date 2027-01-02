import assert from "node:assert/strict";
import { test } from "node:test";
import { spotsOf } from "../../src/ui/ladder/campSquare.ts";

test("everybody has a place of their own on the square, between the houses", () => {
  for (let count = 1; count <= 10; count++) {
    const spots = spotsOf(count);
    assert.equal(new Set(spots.map(String)).size, count);
    for (const [x, y] of spots) assert.ok(x >= 30 && x <= 70 && y >= 50 && y <= 90, `${count}: ${x}, ${y}`);
  }
});
