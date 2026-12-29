// What fire, water, lightning and blasts do to each other and to the ground (GAME_DESIGN §6). Of `mini`: drum and canister go off
// with attack 8, radius 1, the canister leaves fire; the capacitor does the same as a shock; coolant is wet, frost melts into it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { foresee } from "../../../src/core/battle/foresee.ts";
import { sightAt } from "../../../src/core/battle/mist.ts";
import { findSquad } from "../../../src/core/battle/state.ts";
import type { BattleCommand } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, rules } from "../../fixtures/battle.ts";

const deck: Ground = {
  rules,
  board: readMap({
    id: "deck",
    legend: { d: "deck" },
    rows: Array.from({ length: 3 }, () => "d0 d0 d0 d0 d0 d0 d0 d0 d0"),
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row = 1) => hexKey(fromOffset(column, row));
/** The slinger stands at the left edge and shoots at what stands in the fourth column. */
const shoot: BattleCommand = { type: "hitObstacle", squad: "a1", target: fromOffset(3, 1) };

function scene(
  thing: string,
  ground: Readonly<Record<number, string>>,
  others: readonly number[],
  more: Readonly<Record<string, string>> = {},
): GameState {
  const enemies = others.map((column) => at("welder", column, 1));
  const start = battleOf([at("slinger", 0, 1)], enemies, {}, deck);
  assert.ok(start.battle);
  const board = { ...start.battle.board };
  for (const [column, terrain] of Object.entries(ground))
    board[key(Number(column))] = { hex: fromOffset(Number(column), 1), terrain, height: 0 };
  return { ...start, battle: { ...start.battle, board, obstacles: { [key(3)]: thing, ...more } } };
}
const typesOf = (events: readonly { readonly type: string }[]) => events.map(({ type }) => type);

/** What the display makes of the events has to be what has happened. */
function checked(start: GameState) {
  assert.ok(start.battle);
  const result = play(start, shoot);
  const shown = result.events.reduce(afterEvent, start.battle);
  const { board, obstacles, fires, shades } = result.battle;
  assert.deepEqual(
    [shown.board, shown.obstacles, shown.fires, shown.shades],
    [board, obstacles, fires, shades],
  );
  return result;
}

test("lightning runs through all water that hangs together, and no further", () => {
  const { battle } = checked(scene("capacitor", { 4: "coolant", 5: "coolant", 6: "coolant" }, [6, 7, 8]));
  assert.ok((findSquad(battle, "d1")?.health ?? 20) < 20);
  assert.equal(findSquad(battle, "d2")?.health, 20);
  assert.equal(findSquad(battle, "d3")?.health, 20);
});

test("without water it is a blast like any other, and water does nothing for those", () => {
  assert.equal(findSquad(checked(scene("capacitor", {}, [6])).battle, "d1")?.health, 20);
  const wet = scene("drum", { 4: "coolant", 5: "coolant", 6: "coolant" }, [6]);
  assert.equal(findSquad(checked(wet).battle, "d1")?.health, 20);
});

test("the preview says whom the lightning reaches", () => {
  const foresight = foresee(rules, scene("capacitor", { 4: "coolant", 5: "coolant" }, [5]), shoot);
  assert.ok(foresight.ok);
  const burst = foresight.events.find(({ event }) => event.type === "obstacleBurst");
  assert.ok(burst?.event.type === "obstacleBurst");
  assert.ok(burst.event.hexes.some((hex) => hexKey(hex) === key(5)));
});

test("water does not burn, and ice becomes water where fire reaches it", () => {
  const { battle, events } = checked(scene("canister", { 2: "coolant", 4: "frost", 5: "frost" }, [8]));
  assert.equal(battle.fires[key(2)], undefined);
  assert.equal(battle.fires[key(4)], undefined);
  assert.ok(battle.fires[key(4, 0)] ?? battle.fires[key(3, 0)]);
  assert.equal(battle.board[key(4)]?.terrain, "coolant");
  assert.equal(battle.board[key(5)]?.terrain, "frost");
  assert.ok(typesOf(events).includes("groundBurnt"));
});

test("a blast does to rotten ground what a step does, and takes along what is on it", () => {
  const { battle, events } = checked(scene("drum", { 2: "hatch", 4: "loose", 5: "loose" }, [4, 5]));
  assert.equal(battle.board[key(2)]?.terrain, "loose");
  assert.equal(battle.board[key(4)]?.terrain, "shaft");
  assert.equal(findSquad(battle, "d1")?.health, 0);
  assert.ok(events.some((event) => event.type === "squadFell" && event.deep));
  // Out of reach
  assert.equal(battle.board[key(5)]?.terrain, "loose");
  const crate = checked(scene("drum", { 4: "loose" }, [8], { [key(4)]: "slab" }));
  assert.equal(crate.battle.obstacles[key(4)], undefined);
});

test("neither poison nor lightning shakes the ground", () => {
  for (const thing of ["vat", "capacitor"])
    assert.equal(checked(scene(thing, { 4: "loose" }, [8])).battle.board[key(4)]?.terrain, "loose");
});

test("fire on water rises as steam: nobody in it reaches further than their neighbours, until the fire would be out", () => {
  const { battle, events } = checked(scene("canister", { 2: "coolant", 4: "frost" }, [8]));
  // The ice has only just melted: no steam there
  assert.deepEqual(battle.shades, { [key(2)]: { until: battle.round + 1 } });
  assert.equal(sightAt(battle, fromOffset(2, 1)), 1);
  assert.equal(sightAt(battle, fromOffset(2, 1), battle.round + 2), Number.POSITIVE_INFINITY);
  assert.ok(typesOf(events).includes("steamRose"));
  // Without fire there is none
  assert.deepEqual(checked(scene("drum", { 2: "coolant" }, [8])).battle.shades, {});
});
