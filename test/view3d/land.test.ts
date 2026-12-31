import assert from "node:assert/strict";
import { test } from "node:test";
import { distance, hexKey, neighbours } from "../../src/core/hex.ts";
import { readMap } from "../../src/core/map.ts";
import { widened } from "../../src/view3d/land.ts";

const land = readMap({ id: "land", legend: { g: "grass", w: "water" }, rows: ["g0 g0 w0", "g1 g0 w0"] });

test("the painted land goes on for one hex, like what lies beside it, and stays as it is itself", () => {
  const all = widened(land);
  for (const [key, field] of land) assert.equal(all.get(key), field);
  for (const { hex } of land.values()) for (const next of neighbours(hex)) assert.ok(all.has(hexKey(next)));
  for (const [key, { hex, terrain, height }] of all) {
    if (land.has(key)) continue;
    const beside = [...land.values()].filter((field) => distance(field.hex, hex) === 1);
    assert.ok(beside.some((field) => field.terrain === terrain && field.height === height));
  }
});
