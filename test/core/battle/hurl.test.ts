// Cannons (GAME_DESIGN §6). The sling of `mini` throws whoever climbs in up to 4 hexes behind it, with 9 for everybody around there.
import assert from "node:assert/strict";
import { test } from "node:test";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, type HexKey, hexKey } from "../../../src/core/hex.ts";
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
const climbIn: Command = { type: "hitObstacle", squad: "a1", target: fromOffset(3, 2) };
type Placed = Parameters<typeof at>;

function beside(
  own: readonly Placed[],
  foes: readonly Placed[],
  others: Readonly<Record<HexKey, string>> = {},
): GameState & { readonly battle: BattleState } {
  const state = battleOf(
    own.map((one) => at(...one)),
    foes.map((one) => at(...one)),
    {},
    deck,
  );
  assert.ok(state.battle);
  const obstacles = { [key(3)]: "sling", ...others };
  return { ...state, battle: { ...state.battle, obstacles, active: "a1" } };
}

test("whoever climbs in flies over everything and hits friend and foe around where they land", () => {
  const start = beside(
    [
      ["welder", 2, 2],
      ["welder", 7, 1],
    ],
    [
      ["welder", 5, 2],
      ["welder", 8, 2],
    ],
    { [key(4)]: "slab" },
  );
  const { battle, events } = play(start, climbIn);
  const [hurled] = events;
  assert.ok(hurled?.type === "squadHurled");
  assert.equal(findSquad(battle, "a1") && hexKey(hurled.to), key(7));
  assert.equal(findSquad(battle, "d2")?.health, 20 - (9 - 3));
  assert.equal(findSquad(battle, "a2")?.health, 20 - (9 - 3));
  assert.equal(findSquad(battle, "d1")?.health, 20);
  assert.equal(findSquad(battle, "a1")?.health, 20);
  assert.equal(battle.obstacles[key(3)], "sling-empty");
});

test("it is less far if somebody stands there, and nobody climbs in if there is no room at all", () => {
  const taken = play(beside([["welder", 2, 2]], [["welder", 7, 2]]), climbIn);
  const [hurled] = taken.events;
  assert.ok(hurled?.type === "squadHurled");
  assert.equal(hexKey(hurled.to), key(6));
  const full = beside([["welder", 2, 2]], [["welder", 9, 2]], {
    ...{ [key(4)]: "slab", [key(5)]: "slab", [key(6)]: "slab", [key(7)]: "slab" },
  });
  assert.throws(() => play(full, climbIn));
});

test("the display knows from the events alone what has happened, and shows flight and blows as one", () => {
  const start = beside([["welder", 2, 2]], [["welder", 8, 2]]);
  const { battle, events } = play(start, climbIn);
  const shown = events.reduce(afterEvent, start.battle);
  assert.deepEqual(shown.obstacles, battle.obstacles);
  const seen = ({ squads }: BattleState) => squads.map(({ health, hex }) => [health, hexKey(hex)]);
  assert.deepEqual(seen(shown), seen(battle));
  const [first] = beatsOf(start.battle, events);
  assert.ok(first?.events.some(({ type }) => type === "squadHit"));
});
