// Gloves on a spring (GAME_DESIGN §6). The piston of `mini` reaches 2 hexes, hits with 6 and throws 3 hexes far.
import assert from "node:assert/strict";
import { test } from "node:test";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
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
const open: Command = { type: "hitObstacle", squad: "a1", target: fromOffset(3, 2) };
type Placed = Parameters<typeof at>;

function beside(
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
  const obstacles = { [key(3)]: "piston", ...others };
  return { ...state, battle: { ...state.battle, obstacles, active: "a1" } };
}
const placeOf = (battle: BattleState, id: string) => {
  const squad = findSquad(battle, id);
  return squad && hexKey(squad.hex);
};

test("the first one behind it is hit and flies straight on, and nobody else", () => {
  const start = beside(
    [["welder", 2, 2]],
    [
      ["welder", 5, 2],
      ["welder", 10, 2],
    ],
  );
  const { battle, events } = play(start, open);
  assert.equal(events[0]?.type, "glovePunched");
  assert.equal(findSquad(battle, "d1")?.health, 20 - (6 - 3));
  assert.equal(placeOf(battle, "d1"), key(8));
  assert.equal(placeOf(battle, "d2"), key(10));
  assert.equal(battle.obstacles[key(3)], "piston-spent");
});

test("a friend flies as well, and whoever defends only takes the blow", () => {
  const friend = play(
    beside(
      [
        ["welder", 2, 2],
        ["welder", 4, 2],
      ],
      [["welder", 11, 0]],
    ),
    open,
  );
  assert.equal(placeOf(friend.battle, "a2"), key(7));
  const steady = beside([["welder", 2, 2]], [["welder", 4, 2]], {}, { d1: { defending: true } });
  const { battle } = play(steady, open);
  assert.equal(placeOf(battle, "d1"), key(4));
  assert.ok((findSquad(battle, "d1")?.health ?? 20) < 20);
});

test("nobody opens it for nothing: too far away, or a wall in between", () => {
  const far = beside([["welder", 2, 2]], [["welder", 6, 2]]);
  assert.equal(refusal(far, open), "noEffect");
  const wall = beside([["welder", 2, 2]], [["welder", 5, 2]], { [key(4)]: "slab" });
  assert.equal(refusal(wall, open), "noEffect");
});

test("the display knows from the events alone what has happened, and shows glove and blow as one", () => {
  const start = beside([["welder", 2, 2]], [["welder", 4, 2]]);
  const { battle, events } = play(start, open);
  const shown = events.reduce(afterEvent, start.battle);
  assert.deepEqual(shown.obstacles, battle.obstacles);
  const seen = ({ squads }: BattleState) => squads.map(({ health, hex }) => [health, hexKey(hex)]);
  assert.deepEqual(seen(shown), seen(battle));
  const [first] = beatsOf(start.battle, events);
  assert.ok(first?.events.some(({ type }) => type === "squadHit"));
});
