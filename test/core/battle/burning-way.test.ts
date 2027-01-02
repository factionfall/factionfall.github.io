// Walking through fire costs health for each burning hex on the way (GAME_DESIGN §6), and some are made for it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { apply } from "../../../src/core/apply.ts";
import { harmAt } from "../../../src/core/battle/effects.ts";
import type { Fires } from "../../../src/core/battle/state.ts";
import { battleEvents } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import type { UnitDef } from "../../../src/story/types.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, board, rules as mini } from "../../fixtures/battle.ts";

const plain = { health: 40, attack: 10, armour: 0, speed: 4, initiative: 9, range: 1 };
const units: UnitDef[] = [
  { ...plain, id: "walker" },
  { ...plain, id: "runner", speed: 12 },
  { ...plain, id: "imp", fireproof: true },
  { ...plain, id: "foe", initiative: 5 },
];
const rules = { ...mini, units: [...mini.units, ...units] };
const ground = { rules, board, attacker: "amber", defender: "violet" };
const rows = [0, 1, 2, 3, 4];
/** Columns that burn from edge to edge, so that there is no way around. */
const walls = (...columns: readonly number[]): Fires =>
  Object.fromEntries(
    columns.flatMap((column) => rows.map((row) => [hexKey(fromOffset(column, row)), { harm: 6, until: 9 }])),
  );

function walk(unit: string, fires: Fires, [column, row]: readonly [number, number], health?: number) {
  const start = battleOf([at(unit, 0, 2)], [at("foe", 4, 4)], {}, ground);
  assert.ok(start.battle);
  const squads = start.battle.squads.map((squad) =>
    squad.id === "a1" && health !== undefined ? { ...squad, health } : squad,
  );
  const before = { ...start.battle, fires, squads };
  const to = fromOffset(column, row);
  const result = apply(rules, { ...start, battle: before }, { type: "moveSquad", squad: "a1", to });
  assert.ok(result.ok, result.ok ? "" : result.reason);
  assert.ok(result.state.battle);
  const events = battleEvents(result.events);
  // The display knows from the events alone
  const shown = events.reduce(afterEvent, before);
  const [walker, seen] = [result.state.battle, shown].map(({ squads: all }) =>
    all.find(({ id }) => id === "a1"),
  );
  assert.equal(seen?.health, walker?.health);
  assert.deepEqual(seen?.hex, walker?.hex);
  return { walker, types: events.map(({ type }) => type) };
}

test("each burning hex on the way costs health, the last one only at the end of the turn", () => {
  assert.equal(walk("walker", walls(1), [2, 2]).walker?.health, 34);
  assert.equal(walk("walker", walls(1, 2), [3, 2]).walker?.health, 28);
  assert.equal(walk("walker", walls(2), [2, 2]).walker?.health, 40);
  assert.deepEqual(walk("walker", walls(1), [2, 2]).types, ["squadMoved", "squadHarmed"]);
});

test("whoever can get there without the fire goes around it", () => {
  const one = { [hexKey(fromOffset(1, 2))]: { harm: 6, until: 9 } };
  assert.equal(walk("runner", one, [2, 2]).walker?.health, 40);
  assert.equal(walk("walker", one, [2, 2]).walker?.health, 34, "too slow for the way around");
});

test("leaving a fire costs nothing: standing in it already did", () => {
  assert.equal(walk("walker", walls(0), [1, 2]).walker?.health, 40);
});

test("whoever does not survive the way falls in the fire", () => {
  const { walker, types } = walk("walker", walls(1, 2), [3, 2], 5);
  assert.equal(walker?.health, 0);
  assert.equal(walker && harmAt(rules, { ...fresh(), fires: walls(1, 2) }, walker.hex), 6);
  assert.ok(types.includes("squadRouted"));
});

test("fire does nothing to whoever is fireproof, but it opens no doors", () => {
  const fires = walls(1, 2);
  assert.equal(walk("imp", fires, [3, 2]).walker?.health, 40);
  assert.equal(harmAt(rules, { ...fresh(), fires }, fromOffset(1, 2), "imp"), 0);
});

function fresh() {
  const { battle } = battleOf([at("walker", 0, 2)], [at("foe", 4, 4)], {}, ground);
  assert.ok(battle);
  return battle;
}
