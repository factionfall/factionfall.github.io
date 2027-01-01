// Fishing rods and hot pots (GAME_DESIGN §6). The grab arm of `mini` reaches 5 hexes, its heater gives two attacks 4 more damage each.
import assert from "node:assert/strict";
import { test } from "node:test";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { BattleEvent, Command } from "../../../src/core/commands.ts";
import { fromOffset, type HexKey, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { beatsOf } from "../../../src/view/beats.ts";
import { at, battleOf, type Ground, play, refusal, rules } from "../../fixtures/battle.ts";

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
const use: Command = { type: "hitObstacle", squad: "a1", target: fromOffset(3, 2) };
type Placed = Parameters<typeof at>;

function beside(
  thing: string,
  own: readonly Placed[],
  foes: readonly Placed[],
  others: Readonly<Record<HexKey, string>> = {},
  change: Parameters<typeof battleOf>[2] = {},
): GameState & { readonly battle: BattleState } {
  const state = battleOf(
    own.map((one) => at(...one)),
    foes.map((one) => at(...one)),
    change,
    deck,
  );
  assert.ok(state.battle);
  const obstacles = { [key(3)]: thing, ...others };
  return { ...state, battle: { ...state.battle, obstacles, active: "a1" } };
}
const showsAll = (start: BattleState, end: BattleState, events: readonly BattleEvent[]) => {
  const shown = events.reduce(afterEvent, start);
  const seen = ({ obstacles, board, squads }: BattleState) => [
    obstacles,
    board,
    squads.map(({ health, hex, weapon }) => [health, hexKey(hex), weapon]),
  ];
  assert.deepEqual(seen(shown), seen(end));
};

const standsOn = ({ squads }: BattleState, id: string) =>
  hexKey(squads.find((one) => one.id === id)?.hex ?? { q: 99, r: 99 });

test("the first one in the line is pulled up to the rod, and nobody behind them", () => {
  const start = beside(
    "grab-arm",
    [["welder", 2, 2]],
    [
      ["slinger", 7, 2],
      ["slinger", 8, 2],
      ["welder", 11, 4],
    ],
  );
  const { battle, events } = play(start, use);
  assert.equal(standsOn(battle, "d1"), key(4));
  assert.equal(standsOn(battle, "d2"), key(8));
  assert.equal(findSquad(battle, "d1")?.health, 12);
  assert.equal(battle.obstacles[key(3)], "grab-arm-stuck");
  assert.deepEqual(
    beatsOf(start.battle, events)
      .slice(0, 2)
      .map((beat) => beat.events[0]?.type),
    ["hookCast", "squadCarried"],
  );
  showsAll(start.battle, battle, events);
});

test("a friend can be fetched as well", () => {
  const start = beside(
    "grab-arm",
    [
      ["welder", 2, 2],
      ["slinger", 6, 2],
    ],
    [["welder", 11, 2]],
  );
  assert.equal(standsOn(play(start, use).battle, "a2"), key(4));
});

test("whoever is pulled over a hole falls into it", () => {
  const start = beside(
    "grab-arm",
    [["welder", 2, 2]],
    [
      ["slinger", 7, 2],
      ["welder", 11, 2],
    ],
  );
  const hole = start.battle.board[key(5)];
  assert.ok(hole);
  const board = { ...start.battle.board, [key(5)]: { ...hole, terrain: "shaft" } };
  const { battle, events } = play({ ...start, battle: { ...start.battle, board } }, use);
  assert.ok(events.some(({ type }) => type === "squadFell"));
  assert.equal(findSquad(battle, "d1")?.health, 0);
  showsAll({ ...start.battle, board }, battle, events);
});

test("nobody casts at somebody who is there already, who holds on, who is too far away or behind a wall", () => {
  const foe = (column: number): Placed[] => [
    ["slinger", column, 2],
    ["welder", 11, 4],
  ];
  const own: Placed[] = [["welder", 2, 2]];
  assert.equal(refusal(beside("grab-arm", own, foe(4)), use), "noEffect");
  assert.equal(refusal(beside("grab-arm", own, foe(6), {}, { d1: { defending: true } }), use), "noEffect");
  assert.equal(refusal(beside("grab-arm", own, foe(9)), use), "noEffect");
  assert.equal(refusal(beside("grab-arm", own, foe(7), { [key(5)]: "slab" }), use), "noEffect");
});

test("whoever eats from the pot burns with their next attacks, and the pot is empty", () => {
  const start = beside("heater", [["welder", 2, 2]], [["welder", 11, 2]]);
  const { battle, events } = play(start, use);
  assert.deepEqual(findSquad(battle, "a1")?.weapon, { attacks: 2, harm: 4 });
  assert.equal(battle.obstacles[key(3)], "heater-cold");
  assert.deepEqual(
    beatsOf(start.battle, events)[0]?.events.map(({ type }) => type),
    ["potTasted", "weaponImbued"],
  );
  showsAll(start.battle, battle, events);
});

test("nobody eats who burns as much already, but ice makes way for it", () => {
  const foes: Placed[] = [["welder", 11, 2]];
  const burning = (attacks: number, harm: number) =>
    beside("heater", [["welder", 2, 2]], foes, {}, { a1: { weapon: { attacks, harm } } });
  assert.equal(refusal(burning(2, 4), use), "noEffect");
  assert.deepEqual(findSquad(play(burning(2, 0), use).battle, "a1")?.weapon, { attacks: 2, harm: 4 });
  assert.deepEqual(findSquad(play(burning(1, 4), use).battle, "a1")?.weapon, { attacks: 2, harm: 4 });
});
