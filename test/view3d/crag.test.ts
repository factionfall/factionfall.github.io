import assert from "node:assert/strict";
import { test } from "node:test";
import { Box3, Vector3 } from "three";
import { type Hex, neighbours } from "../../src/core/hex.ts";
import { type CragLook, Crags } from "../../src/view3d/crag.ts";
import { rim, spaceAt } from "../../src/view3d/space.ts";

const look: CragLook = { turf: [0, 255, 0], rock: [120, 90, 60], dark: [0, 0, 0] };
const home: Hex = { q: 0, r: 0 };
const hexes = [home, ...neighbours(home)];
const middles = hexes.map((hex) => spaceAt(hex, 0));

test("the rock of two hexes meets without a gap", () => {
  const crags = new Crags(middles);
  const rims = middles.map((middle) => {
    const places: Vector3[] = [];
    crags.under(middle, look, ([a, b]) => places.push(a as Vector3, b as Vector3));
    return places;
  });
  const [first = [], second = []] = rims;
  const shared = first.filter((place) => second.some((other) => other.distanceTo(place) < 1e-9));
  // Each of the places along one edge, twice as the end of one piece and the start of the next
  assert.ok(new Set(shared.map(({ x, z }) => `${x} ${z}`)).size >= 4);
});

test("an edge begins at the ground, hangs down and never rises above it", () => {
  const crags = new Crags(middles);
  const [from, to] = [new Vector3(...corner(0)), new Vector3(...corner(1))];
  const all: Vector3[] = [];
  const keep = (corners: readonly Vector3[]) => all.push(...corners);
  crags.edge(from, to, look, { turf: keep, rock: keep });
  const box = new Box3().setFromPoints(all);
  assert.equal(box.max.y, 0);
  assert.ok(box.min.y < -1.5, `only ${box.min.y} deep`);
});

const corner = (index: number): [number, number, number] => {
  const [x, z] = rim()[index] ?? [0, 0];
  return [x, 0, z];
};
