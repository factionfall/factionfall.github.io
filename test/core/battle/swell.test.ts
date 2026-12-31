// Snowballs (GAME_DESIGN §6). That of `mini`: the clod rolls 3 hexes, hits with 4 and 1 more for each hex, and the big one with 8 and 2.
import assert from "node:assert/strict";
import { test } from "node:test";
import { findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, refusal, rules } from "../../fixtures/battle.ts";

const deck = (row = "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0"): Ground => ({
  rules,
  board: readMap({ id: "deck", legend: { d: "deck", x: "void" }, rows: [row, row, row] }),
  attacker: "amber",
  defender: "violet",
});
const key = (column: number) => hexKey(fromOffset(column, 1));
const kick = (column = 1): Command => ({
  ...{ type: "hitObstacle", squad: "a1" },
  target: fromOffset(column, 1),
});
const typesOf = (events: readonly { readonly type: string }[]) => events.map(({ type }) => type);

function row(ball: string, target: number, things: Readonly<Record<string, string>> = {}): GameState {
  const start = battleOf([at("welder", 0, 1)], [at("welder", target, 1)], {}, deck());
  assert.ok(start.battle);
  return { ...start, battle: { ...start.battle, obstacles: { [key(1)]: ball, ...things } } };
}

test("whoever rolls it and hits nothing makes it bigger, up to the last size", () => {
  const { battle, events } = play(row("clod", 9), kick());
  assert.deepEqual(battle.obstacles, { [key(4)]: "clod-big" });
  assert.ok(events[0]?.type === "obstacleRolled" && events[0].leaves === "clod-big");
  const last = play(row("clod-big", 9), kick());
  assert.deepEqual(last.battle.obstacles, { [key(4)]: "clod-big" });
  assert.ok(last.events[0]?.type === "obstacleRolled" && last.events[0].leaves === undefined);
});

test("it falls apart on whoever it hits, and a big one hits harder and pushes further", () => {
  // Armour 3
  for (const [ball, damage, pushed] of [
    ["clod", 4 + 2 - 3, 1],
    ["clod-big", 8 + 4 - 3, 2],
  ] as const) {
    const { battle, events } = play(row(ball, 4), kick());
    assert.equal(findSquad(battle, "d1")?.health, 20 - damage);
    assert.deepEqual(findSquad(battle, "d1")?.hex, fromOffset(4 + pushed, 1));
    assert.deepEqual(battle.obstacles, {});
    assert.deepEqual(typesOf(events).slice(0, 5), [
      "obstacleRolled",
      "obstacleRammed",
      "obstacleBroken",
      "squadHit",
      "squadCarried",
    ]);
  }
});

test("a wall is the end of it as well, and so is a blast", () => {
  const walled = play(row("clod", 9, { [key(4)]: "slab" }), kick());
  assert.deepEqual(typesOf(walled.events).slice(0, 2), ["obstacleRolled", "obstacleBroken"]);
  assert.deepEqual(walled.battle.obstacles, { [key(4)]: "slab" });
  const blown = play(row("drum", 9, { [key(5)]: "slab", [key(6)]: "clod" }), kick());
  assert.equal(blown.battle.obstacles[key(6)], "clod", "out of its reach");
  const near = play(row("drum", 9, { [key(4)]: "clod" }), kick());
  assert.deepEqual(near.battle.obstacles, {});
});

test("without a run-up nobody can throw it", () => {
  assert.equal(refusal(row("clod", 2), kick()), "tooClose");
});

test("the display knows from the events alone what is left", () => {
  for (const [ball, target] of [
    ["clod", 9],
    ["clod", 4],
    ["clod-big", 4],
  ] as const) {
    const start = row(ball, target);
    assert.ok(start.battle);
    const { battle, events } = play(start, kick());
    const shown = events.reduce(afterEvent, start.battle);
    assert.deepEqual(shown.obstacles, battle.obstacles);
    assert.deepEqual(findSquad(shown, "d1")?.hex, findSquad(battle, "d1")?.hex);
  }
});
