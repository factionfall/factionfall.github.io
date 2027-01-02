import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { fallOf } from "../../src/view3d/crag.ts";
import { isLiquid } from "../../src/view3d/liquid.ts";

test("only what shines and ripples is water", () => {
  assert.ok(isLiquid({ shiny: true, texture: "ripples" }));
  assert.ok(!isLiquid({ shiny: true, texture: "plates" }), "ice");
  assert.ok(!isLiquid({ texture: "ripples" }), "sand");
  assert.ok(!isLiquid({}));
});

test("water falls in front of the rock, never through the ground", () => {
  const middle = new Vector3(0, 2, 0);
  const all: Vector3[] = [];
  fallOf(
    new Vector3(-1, 2, 1),
    new Vector3(1, 2, 1),
    middle,
    [
      [255, 255, 255],
      [0, 0, 0],
    ],
    (corners) => {
      all.push(...corners);
    },
  );
  assert.ok(all.every(({ y, z }) => y <= 2 && z >= 1));
  assert.ok(Math.min(...all.map(({ y }) => y)) < -2);
});
