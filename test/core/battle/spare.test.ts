// Scapegoats (GAME_DESIGN §6). The clerk of `mini` takes one blow, is cross, takes another one and butts whoever it was for 2 hexes away.
import assert from "node:assert/strict";
import { test } from "node:test";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { BattleEvent, Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { beatsOf } from "../../../src/view/beats.ts";
import { at, battleOf, type Ground, play, rules } from "../../fixtures/battle.ts";

const deck: Ground = {
  rules,
  board: readMap({
    id: "deck",
    legend: { d: "deck" },
    rows: Array.from({ length: 5 }, () => Array(12).fill("d0").join(" ")),
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row = 2) => hexKey(fromOffset(column, row));
const strike: Command = { type: "attack", squad: "a1", target: "d1" };
type Placed = Parameters<typeof at>;

function around(
  thing: string,
  own: readonly Placed[],
  foes: readonly Placed[],
  change: Parameters<typeof battleOf>[2] = {},
): GameState & { readonly battle: BattleState } {
  const state = battleOf(
    own.map((one) => at(...one)),
    foes.map((one) => at(...one)),
    change,
    deck,
  );
  assert.ok(state.battle);
  return { ...state, battle: { ...state.battle, obstacles: { [key(5)]: thing }, active: "a1" } };
}
const seen = ({ squads, obstacles }: BattleState) => [
  obstacles,
  ...squads.map(({ health, hex }) => [health, hexKey(hex)]),
];
const shownBy = (start: BattleState, events: readonly BattleEvent[]) => events.reduce(afterEvent, start);

test("it takes the blow for whoever stands beside it, and they still answer", () => {
  const start = around("clerk", [["welder", 3, 2]], [["welder", 4, 2]]);
  const { battle, events } = play(start, strike);
  assert.equal(findSquad(battle, "d1")?.health, 20);
  assert.ok((findSquad(battle, "a1")?.health ?? 20) < 20);
  assert.equal(battle.obstacles[key(5)], "clerk-cross");
  assert.deepEqual(seen(shownBy(start.battle, events)), seen(battle));
  const [first] = beatsOf(start.battle, events);
  assert.deepEqual(
    first?.events.map(({ type }) => type),
    ["squadHit", "hitSpared"],
  );
});

test("then it has had enough: it butts them away, is gone, and nobody answers from there", () => {
  const start = around("clerk-cross", [["welder", 4, 1]], [["welder", 4, 2]]);
  const { battle, events } = play(start, strike);
  assert.equal(findSquad(battle, "d1")?.health, 20);
  assert.equal(hexKey(findSquad(battle, "d1")?.hex ?? fromOffset(0, 0)), key(2));
  assert.equal(findSquad(battle, "a1")?.health, 20);
  assert.equal(battle.obstacles[key(5)], undefined);
  assert.deepEqual(seen(shownBy(start.battle, events)), seen(battle));
});

test("whoever defends is not butted away", () => {
  const start = around("clerk-cross", [["welder", 3, 2]], [["welder", 4, 2]], { d1: { defending: true } });
  const { battle } = play(start, strike);
  assert.equal(hexKey(findSquad(battle, "d1")?.hex ?? fromOffset(0, 0)), key(4));
  assert.equal(battle.obstacles[key(5)], undefined);
});

test("whoever wards the blow off needs no goat, and beside nobody it takes nothing", () => {
  const warded = around("clerk", [["welder", 3, 2]], [["welder", 4, 2]], { d1: { ward: 1 } });
  assert.equal(play(warded, strike).battle.obstacles[key(5)], "clerk");
  const away = around("clerk", [["welder", 2, 2]], [["welder", 3, 2]]);
  const { battle } = play(away, strike);
  assert.equal(battle.obstacles[key(5)], "clerk");
  assert.ok((findSquad(battle, "d1")?.health ?? 20) < 20);
});
