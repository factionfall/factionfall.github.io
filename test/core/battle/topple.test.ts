// Columns that fall over (GAME_DESIGN §6). That of `mini`: the mast is 2 hexes long and hits with 8. Everything in one row but the
// blast, which throws them away from its middle.
import assert from "node:assert/strict";
import { test } from "node:test";
import { findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, raised, refusal, rules } from "../../fixtures/battle.ts";

const deck: Ground = {
  rules,
  board: readMap({
    id: "deck",
    legend: { d: "deck" },
    rows: Array.from({ length: 5 }, () => "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0"),
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row = 2) => hexKey(fromOffset(column, row));
const hit = (column: number): Command => ({
  type: "hitObstacle",
  squad: "a1",
  target: fromOffset(column, 2),
});

/** The welder at 0, enemies in the same row, and whatever stands there. */
function row(foes: readonly number[], things: Readonly<Record<string, string>>, own = "welder"): GameState {
  const start = battleOf(
    [at(own, 0, 2)],
    foes.map((column) => at("welder", column, 2)),
    {},
    deck,
  );
  assert.ok(start.battle);
  return { ...start, battle: { ...start.battle, obstacles: things } };
}
const typesOf = (events: readonly { readonly type: string }[]) => events.map(({ type }) => type);

test("it falls away from whoever pushes it, on everybody in its length", () => {
  const start = row([2, 3, 4], { [key(1)]: "mast" });
  assert.ok(start.battle);
  const { battle, events } = play(start, hit(1));
  // Attack 8, armour 3
  assert.deepEqual(
    ["d1", "d2", "d3"].map((id) => findSquad(battle, id)?.health),
    [15, 15, 20],
  );
  assert.deepEqual(events[0], {
    ...{ type: "obstacleToppled", squad: "a1", obstacle: "mast", hex: fromOffset(1, 2) },
    hexes: [fromOffset(2, 2), fromOffset(3, 2)],
  });
  assert.deepEqual(battle.obstacles, {});
  assert.deepEqual(events.reduce(afterEvent, start.battle).obstacles, {});
});

test("one takes the next along, and whoever stands between two is hit once", () => {
  const { battle, events } = play(
    row([2, 6, 8], { [key(1)]: "mast", [key(3)]: "mast", [key(5)]: "mast" }),
    hit(1),
  );
  assert.deepEqual(typesOf(events).slice(0, 5), [
    ...["obstacleToppled", "obstacleToppled", "obstacleToppled"],
    ...["squadHit", "squadHit"],
  ]);
  assert.deepEqual(
    ["d1", "d2", "d3"].map((id) => findSquad(battle, id)?.health),
    [15, 15, 20],
  );
  assert.deepEqual(battle.obstacles, {});
});

test("a gap that is too wide ends it, and one beside the line stays", () => {
  const things = { [key(1)]: "mast", [key(4)]: "mast", [key(2, 1)]: "mast" };
  assert.deepEqual(play(row([8], things), hit(1)).battle.obstacles, {
    [key(4)]: "mast",
    [key(2, 1)]: "mast",
  });
});

test("only from beside it, and not without room", () => {
  assert.equal(refusal(row([8], { [key(2)]: "mast" }), hit(2)), "outOfRange");
  assert.equal(refusal(row([8], { [key(2)]: "mast" }, "slinger"), hit(2)), "outOfRange");
  assert.equal(refusal(raised(row([8], { [key(1)]: "mast" }), 2, 2, 1), hit(1)), "noRoom");
  // Higher ground further on only makes it shorter
  const { events } = play(raised(row([8], { [key(1)]: "mast" }), 3, 2, 1), hit(1));
  assert.ok(events[0]?.type === "obstacleToppled" && events[0].hexes.length === 1);
});

test("what goes off beside it throws it over, away from the blast", () => {
  // The drum rolls from 1 to 3 and goes off against the first mast
  const { battle, events } = play(row([6, 9], { [key(1)]: "drum", [key(4)]: "mast" }), hit(1));
  assert.deepEqual(typesOf(events).slice(0, 4), [
    "obstacleRolled",
    "obstacleBurst",
    "obstacleToppled",
    "squadHit",
  ]);
  assert.equal(findSquad(battle, "d1")?.health, 15);
  assert.deepEqual(battle.obstacles, {});
});

test("it sets off what it falls on", () => {
  const { events } = play(row([8], { [key(1)]: "mast", [key(3)]: "drum" }), hit(1));
  assert.deepEqual(typesOf(events).slice(0, 2), ["obstacleToppled", "obstacleBurst"]);
});

test("a blast from afar throws it over as well, but not one right on top of it", () => {
  const blast = (column: number): Command => ({
    ...{ type: "useAbility", squad: "a1", ability: 0 },
    target: fromOffset(column, 2),
  });
  const start = row([2, 5], { [key(4)]: "mast" }, "launcher");
  assert.equal(findSquad(play(start, blast(3)).battle, "d2")?.health, 15);
  const above = play(start, blast(4)).battle;
  assert.deepEqual(above.obstacles, { [key(4)]: "mast" });
});
