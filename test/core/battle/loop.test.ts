// Boomerangs and beds (GAME_DESIGN §6). The drone of `mini` flies 3 hexes each side and hits with 6, its cot heals 8.
import assert from "node:assert/strict";
import { test } from "node:test";
import { loopFrom } from "../../../src/core/battle/loop.ts";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { BattleEvent, Command } from "../../../src/core/commands.ts";
import { distance, fromOffset, type HexKey, hexKey, neighbours, sameHex } from "../../../src/core/hex.ts";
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
    squads.map(({ health, hex }) => [health, hexKey(hex)]),
  ];
  assert.deepEqual(seen(shown), seen(end));
};

test("it flies a triangle and comes back: whoever is on its way is hit, whoever is inside is not", () => {
  // From the rack at 3,2 to 6,2, down to 4 rows on … and home again
  const way = loopFrom(
    beside("drone-rack", [["welder", 2, 2]], [["welder", 9, 0]]).battle,
    fromOffset(2, 2),
    fromOffset(3, 2),
    3,
  );
  assert.equal(way.length, 8);
  const [last] = way.slice(-1);
  assert.ok(last && distance(last, fromOffset(3, 2)) === 1);
  assert.ok(!way.some((hex) => sameHex(hex, fromOffset(2, 2))));
  const inside = { q: fromOffset(3, 2).q + 1, r: fromOffset(3, 2).r + 1 };
  assert.ok(!way.some((hex) => sameHex(hex, inside)));
  assert.equal(neighbours(inside).filter((hex) => way.some((one) => sameHex(one, hex))).length, 6);
});

test("friend and foe on its way are hit, and the rack stays as it is", () => {
  const start = beside(
    "drone-rack",
    [
      ["welder", 2, 2],
      ["welder", 4, 2],
    ],
    [
      ["welder", 6, 2],
      ["welder", 9, 2],
    ],
  );
  const { battle, events } = play(start, use);
  for (const id of ["a2", "d1"]) assert.equal(findSquad(battle, id)?.health, 20 - (6 - 3));
  assert.equal(findSquad(battle, "d2")?.health, 20);
  assert.equal(battle.obstacles[key(3)], "drone-rack");
  const [first] = beatsOf(start.battle, events);
  assert.equal(first?.events.filter(({ type }) => type === "squadHit").length, 2);
  showsAll(start.battle, battle, events);
});

test("a wall ends its way, and nobody throws for nothing", () => {
  const wall = beside("drone-rack", [["welder", 2, 2]], [["welder", 5, 2]], { [key(4)]: "slab" });
  assert.equal(refusal(wall, use), "noEffect");
});

test("whoever lies down is healed, sleeps through the next turn, and the bed suffers", () => {
  const start = beside("cot", [["welder", 2, 2]], [["welder", 9, 2]], {}, { a1: { health: 5 } });
  const { battle, events } = play(start, use);
  assert.equal(findSquad(battle, "a1")?.health, 13);
  assert.equal(findSquad(battle, "a1")?.stun, "coming");
  assert.equal(battle.obstacles[key(3)], "cot-worn");
  const [first] = beatsOf(start.battle, events);
  assert.deepEqual(
    first?.events.map(({ type }) => type),
    ["bedUsed", "squadHealed", "squadStunned"],
  );
  showsAll(start.battle, battle, events);
});

test("nobody unhurt goes to bed, nobody twice in a row, and never for more than they can have", () => {
  const foe: Placed[] = [["welder", 9, 2]];
  assert.equal(refusal(beside("cot", [["welder", 2, 2]], foe), use), "noEffect");
  const awake = beside("cot", [["welder", 2, 2]], foe, {}, { a1: { health: 5, stun: "over" } });
  assert.equal(refusal(awake, use), "noEffect");
  const nearly = beside("cot", [["welder", 2, 2]], foe, {}, { a1: { health: 18 } });
  assert.equal(findSquad(play(nearly, use).battle, "a1")?.health, 20);
});
