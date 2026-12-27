// What rolls and does not go off (GAME_DESIGN §6). That of `mini`: the spool rolls 4 hexes, hits with 4 and 2 more for each hex, and
// pushes one hex on.
import assert from "node:assert/strict";
import { test } from "node:test";
import { findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, refusal, rules } from "../../fixtures/battle.ts";

/** Nine by three hexes of flat deck. */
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
const key = (column: number) => hexKey(fromOffset(column, 1));
const kick: Command = { type: "hitObstacle", squad: "a1", target: fromOffset(1, 1) };

/** All in one row: the kicker, the spool, and whoever or whatever stands in its way. */
function row(
  target: number,
  change: Parameters<typeof battleOf>[2] = {},
  things: Readonly<Record<string, string>> = {},
): GameState {
  const start = battleOf([at("welder", 0, 1)], [at("welder", target, 1)], change, deck);
  assert.ok(start.battle);
  return { ...start, battle: { ...start.battle, obstacles: { [key(1)]: "spool", ...things } } };
}
const typesOf = (events: readonly { readonly type: string }[]) => events.map(({ type }) => type);

test("the longer it rolls, the harder it hits, and whoever is hit is pushed on", () => {
  // Armour 3
  for (const [target, damage] of [
    [3, 4 + 2 - 3],
    [5, 4 + 6 - 3],
  ] as const) {
    const start = row(target);
    assert.ok(start.battle);
    const { battle, events } = play(start, kick);
    assert.equal(findSquad(battle, "d1")?.health, 20 - damage);
    assert.deepEqual(findSquad(battle, "d1")?.hex, fromOffset(target + 1, 1));
    // It stays, and can be kicked again
    assert.deepEqual(battle.obstacles, { [key(target - 1)]: "spool" });
    assert.deepEqual(typesOf(events).slice(0, 4), [
      "obstacleRolled",
      "obstacleRammed",
      "squadHit",
      "squadCarried",
    ]);
    // What the display shows is what has happened
    const shown = events.reduce(afterEvent, start.battle);
    assert.deepEqual(shown.obstacles, battle.obstacles);
    assert.deepEqual(findSquad(shown, "d1")?.hex, findSquad(battle, "d1")?.hex);
  }
});

test("friends are hit as well, whoever defends stays where they are", () => {
  const start = battleOf(
    [at("welder", 0, 1), at("welder", 3, 1)],
    [at("welder", 8, 0)],
    { a2: { defending: true } },
    deck,
  );
  assert.ok(start.battle);
  const { events } = play({ ...start, battle: { ...start.battle, obstacles: { [key(1)]: "spool" } } }, kick);
  assert.ok(events.some((event) => event.type === "squadHit" && event.target === "a2"));
  assert.ok(!typesOf(events).includes("squadCarried"));
});

test("it needs a run-up, and stops at a wall or when its way is over", () => {
  assert.equal(refusal(row(2), kick), "tooClose");
  const walled = play(row(8, {}, { [key(4)]: "slab" }), kick);
  assert.deepEqual(typesOf(walled.events).slice(0, 2), ["obstacleRolled", "turnStarted"]);
  assert.deepEqual(walled.battle.obstacles, { [key(3)]: "spool", [key(4)]: "slab" });
  assert.deepEqual(play(row(8), kick).battle.obstacles, { [key(5)]: "spool" });
});

test("it breaks what a blast breaks and sets off what goes off", () => {
  const broken = play(row(8, {}, { [key(4)]: "locker" }), kick);
  assert.deepEqual(broken.battle.obstacles, { [key(3)]: "spool" });
  const burst = play(row(5, {}, { [key(4)]: "drum" }), kick);
  assert.deepEqual(typesOf(burst.events).slice(0, 4), [
    "obstacleRolled",
    "obstacleRammed",
    "obstacleBurst",
    "squadHit",
  ]);
  // 8 - 3 armour
  assert.equal(findSquad(burst.battle, "d1")?.health, 15);
});

test("nobody who has fallen is pushed", () => {
  const { battle, events } = play(row(3, { d1: { health: 1 } }), kick);
  assert.equal(battle.winner, "attacker");
  assert.ok(!typesOf(events).includes("squadCarried"));
});
