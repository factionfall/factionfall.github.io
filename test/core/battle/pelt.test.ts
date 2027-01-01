// Cakes and tubs (GAME_DESIGN §6). The foam gun of `mini` reaches 3 hexes, its tank covers 3 hexes with grease.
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
const placeOf = (battle: BattleState, id: string) => hexKey(findSquad(battle, id)?.hex ?? fromOffset(0, 0));
const showsAll = (start: BattleState, end: BattleState, events: readonly BattleEvent[]) => {
  const shown = events.reduce(afterEvent, start);
  const seen = ({ obstacles, board, squads }: BattleState) => [
    obstacles,
    board,
    squads.map(({ health, hex }) => [health, hexKey(hex)]),
  ];
  assert.deepEqual(seen(shown), seen(end));
};

test("the first one in the line has it in the face and loses a turn, but no health", () => {
  const start = beside(
    "foam-gun",
    [["welder", 2, 2]],
    [
      ["welder", 5, 2],
      ["welder", 6, 2],
    ],
  );
  const { battle, events } = play(start, use);
  assert.equal(findSquad(battle, "d1")?.health, 20);
  assert.ok(events.some((event) => event.type === "squadStunned" && event.target === "d1"));
  assert.ok(!events.some((event) => event.type === "squadStunned" && event.target === "d2"));
  assert.equal(battle.obstacles[key(3)], "foam-gun-empty");
  const [first] = beatsOf(start.battle, events);
  assert.deepEqual(
    first?.events.map(({ type }) => type),
    ["cakeThrown", "squadStunned"],
  );
});

test("nobody throws one for nothing: too far, behind a wall, or dazed already", () => {
  assert.equal(refusal(beside("foam-gun", [["welder", 2, 2]], [["welder", 7, 2]]), use), "noEffect");
  const wall = beside("foam-gun", [["welder", 2, 2]], [["welder", 5, 2]], { [key(4)]: "slab" });
  assert.equal(refusal(wall, use), "noEffect");
  const dazed = beside("foam-gun", [["welder", 2, 2]], [["welder", 5, 2]], {}, { d1: { stun: "coming" } });
  assert.equal(refusal(dazed, use), "noEffect");
});

test("a tub washes everybody in the line over the wet ground and one hex on, the furthest first", () => {
  const start = beside(
    "tank",
    [
      ["welder", 2, 2],
      ["welder", 5, 2],
    ],
    [
      ["welder", 4, 2],
      ["welder", 10, 0],
    ],
  );
  const { battle, events } = play(start, use);
  assert.equal(placeOf(battle, "a2"), key(7));
  assert.equal(placeOf(battle, "d1"), key(6));
  assert.equal(battle.obstacles[key(3)], undefined);
  for (const column of [4, 5, 6]) assert.equal(battle.board[key(column)]?.terrain, "grease");
  assert.equal(battle.board[key(7)]?.terrain, "deck");
  showsAll(start.battle, battle, events);
});

test("whoever defends stays, and a wall stops the water", () => {
  const start = beside(
    "tank",
    [["welder", 2, 2]],
    [["welder", 4, 2]],
    { [key(6)]: "slab" },
    { d1: { defending: true } },
  );
  const { battle, events } = play(start, use);
  assert.equal(placeOf(battle, "d1"), key(4));
  assert.equal(battle.board[key(5)]?.terrain, "grease");
  assert.equal(battle.board[key(6)]?.terrain, "deck");
  assert.equal(battle.obstacles[key(6)], "slab");
  showsAll(start.battle, battle, events);
});
