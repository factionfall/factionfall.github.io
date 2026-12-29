// Carts on rails (GAME_DESIGN §6). The trolley of `mini` hits with 5 and 1 more for each hex. The track runs from 2,2 to the east up to
// 6,2 and there turns down to 6,3.
import assert from "node:assert/strict";
import { test } from "node:test";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, refusal, rules } from "../../fixtures/battle.ts";

const yard: Ground = {
  rules,
  board: readMap({
    id: "yard",
    legend: { d: "deck", t: "track", s: "shaft" },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 t0 t0 t0 t0 t0 d0 d0",
      "d0 d0 d0 d0 d0 d0 t0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 s0 d0",
    ],
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row: number) => hexKey(fromOffset(column, row));
const push: Command = { type: "hitObstacle", squad: "a1", target: fromOffset(2, 2) };

function scene(start: GameState, things: BattleState["obstacles"] = {}): GameState {
  assert.ok(start.battle);
  return { ...start, battle: { ...start.battle, obstacles: { [key(2, 2)]: "trolley", ...things } } };
}
const versus = (...foes: ReturnType<typeof at>[]) =>
  battleOf([at("slinger", 1, 2)], foes, { a1: { initiative: 99 } } as never, yard);

/** What the display makes of the events has to be what has happened. */
function checked(start: GameState): BattleState {
  assert.ok(start.battle);
  const { battle, events } = play(start, push);
  const shown = events.reduce(afterEvent, start.battle);
  const places = ({ squads }: BattleState) => squads.map(({ hex, health }) => [hexKey(hex), health]);
  assert.deepEqual(places(shown), places(battle));
  assert.deepEqual(shown.obstacles, battle.obstacles);
  return battle;
}

test("a cart follows its rails to the end, around a bend as well, and stays there", () => {
  const battle = checked(scene(versus(at("welder", 0, 0))));
  assert.deepEqual(battle.obstacles, { [key(6, 3)]: "trolley" });
});

test("whoever is in its way is hit once and shoved on before it", () => {
  const start = scene(versus(at("welder", 4, 2)));
  const battle = checked(start);
  const target = findSquad(battle, "d1");
  assert.ok(target);
  // One hex of run-up: 6 against an armour of 3
  assert.equal(
    target.health,
    20 -
      play(start, push)
        .events.flatMap((one) => (one.type === "squadHit" ? [one.damage] : []))
        .reduce((a, b) => a + b, 0),
  );
  assert.equal(play(start, push).events.filter(({ type }) => type === "squadHit").length, 1);
  // Straight on where the rails turn: out of the way
  assert.equal(hexKey(target.hex), key(7, 2));
  assert.deepEqual(battle.obstacles, { [key(6, 3)]: "trolley" });
});

test("whoever defends stops it, and it stops before them", () => {
  const start = scene(versus(at("welder", 4, 2)));
  assert.ok(start.battle);
  const squads = start.battle.squads.map((one) => (one.id === "d1" ? { ...one, defending: true } : one));
  const battle = checked({ ...start, battle: { ...start.battle, squads } });
  assert.equal(hexKey(findSquad(battle, "d1")?.hex ?? fromOffset(0, 0)), key(4, 2));
  assert.deepEqual(battle.obstacles, { [key(3, 2)]: "trolley" });
});

test("two in a row: there is no room for the first of them", () => {
  const battle = checked(scene(versus(at("welder", 4, 2), at("welder", 5, 2))));
  assert.deepEqual(battle.obstacles, { [key(3, 2)]: "trolley" });
});

test("own people are hit as well, and over an edge everybody is lost", () => {
  const start = scene(versus(at("welder", 0, 0)));
  assert.ok(start.battle);
  const board = { ...start.battle.board };
  const edge = board[key(7, 2)];
  assert.ok(edge);
  board[key(7, 2)] = { ...edge, terrain: "shaft" };
  const own = { ...start.battle.squads[1], id: "a2", side: "attacker", hex: fromOffset(5, 2) } as never;
  const battle = checked({
    ...start,
    battle: { ...start.battle, board, squads: [...start.battle.squads, own] },
  });
  assert.equal(findSquad(battle, "a2")?.health, 0);
});

test("what stands on the rails breaks, and the cart stops there", () => {
  const battle = checked(scene(versus(at("welder", 0, 0)), { [key(5, 2)]: "locker" }));
  assert.deepEqual(battle.obstacles, { [key(4, 2)]: "trolley" });
});

test("it needs a run-up, rails ahead and somebody beside it", () => {
  assert.equal(refusal(scene(versus(at("welder", 3, 2))), push), "tooClose");
  // From below and ahead: away from them there are no rails
  const beyond = scene(battleOf([at("slinger", 3, 2)], [at("welder", 0, 0)], {}, yard));
  assert.equal(refusal(beyond, push), "noRoom");
  const far = scene(battleOf([at("slinger", 0, 2)], [at("welder", 0, 0)], {}, yard));
  assert.equal(refusal(far, push), "outOfRange");
});

test("it can be pushed back again", () => {
  const start = scene(battleOf([at("slinger", 7, 2)], [at("welder", 0, 0)], {}, yard));
  assert.ok(start.battle);
  const there = { ...start, battle: { ...start.battle, obstacles: { [key(6, 2)]: "trolley" } } };
  const { battle } = play(there, { ...push, target: fromOffset(6, 2) } as Command);
  assert.deepEqual(battle.obstacles, { [key(2, 2)]: "trolley" });
});
