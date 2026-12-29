// Turntables (GAME_DESIGN §6). That of `mini`: the carousel turns once. Around 3,2 the hexes are, clockwise from the east:
// 4,2 · 3,3 · 2,3 · 2,2 · 2,1 · 3,1.
import assert from "node:assert/strict";
import { test } from "node:test";
import { legalBattleCommands } from "../../../src/core/battle/apply.ts";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, refusal, rules } from "../../fixtures/battle.ts";

const deck: Ground = {
  rules,
  board: readMap({
    id: "deck",
    legend: { d: "deck" },
    rows: Array.from({ length: 5 }, () => "d0 d0 d0 d0 d0 d0 d0 d0 d0"),
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row: number) => hexKey(fromOffset(column, row));
const turn: Command = { type: "hitObstacle", squad: "a1", target: fromOffset(3, 2) };
const RING = [
  [4, 2],
  [3, 3],
  [2, 3],
  [2, 2],
  [2, 1],
  [3, 1],
] as const;

type Extra = {
  readonly ground?: Readonly<Record<string, string>>;
  readonly things?: BattleState["obstacles"];
};
function scene(start: GameState, { ground = {}, things = {} }: Extra = {}): GameState {
  assert.ok(start.battle);
  const board = { ...start.battle.board };
  for (const [at, terrain] of Object.entries(ground)) {
    const field = board[at as keyof typeof board];
    assert.ok(field);
    board[at as keyof typeof board] = { ...field, terrain };
  }
  return {
    ...start,
    battle: { ...start.battle, board, obstacles: { [key(3, 2)]: "carousel", ...things } },
  };
}

/** What the display makes of the events has to be what has happened. */
function checked(start: GameState): BattleState {
  assert.ok(start.battle);
  const { battle, events } = play(start, turn);
  const shown = events.reduce(afterEvent, start.battle);
  const places = ({ squads }: BattleState) => squads.map(({ hex, health }) => [hexKey(hex), health]);
  assert.deepEqual(places(shown), places(battle));
  assert.deepEqual([shown.obstacles, shown.board], [battle.obstacles, battle.board]);
  return battle;
}
const placeOf = (battle: BattleState, id: string) => findSquad(battle, id)?.hex;

test("everybody around moves on clockwise, whoever turns it as well, and then it is stuck", () => {
  const start = battleOf([at("welder", 2, 2)], [at("welder", 4, 2), at("welder", 6, 2)], {}, deck);
  const battle = checked(scene(start));
  assert.deepEqual(placeOf(battle, "a1"), fromOffset(2, 1));
  assert.deepEqual(placeOf(battle, "d1"), fromOffset(3, 3));
  // Out of reach
  assert.deepEqual(placeOf(battle, "d2"), fromOffset(6, 2));
  assert.equal(battle.obstacles[key(3, 2)], "carousel-stuck");
  assert.ok(!legalBattleCommands(rules, battle).some(({ type }) => type === "hitObstacle"));
});

test("a full ring turns as well", () => {
  const [mine, ...others] = RING.map(([column, row]) => at("welder", column, row));
  assert.ok(mine);
  const battle = checked(scene(battleOf([mine], others, {}, deck)));
  const ids = ["a1", "d1", "d2", "d3", "d4", "d5"];
  assert.deepEqual(
    ids.map((id) => placeOf(battle, id)),
    [...RING.slice(1), RING[0]].map(([column, row]) => fromOffset(column, row)),
  );
});

test("whoever defends stays and is in the way of everybody behind", () => {
  const start = battleOf(
    [at("welder", 3, 1)],
    [at("welder", 3, 3), at("welder", 4, 2), at("welder", 2, 2)],
    { d1: { defending: true } },
    deck,
  );
  const battle = checked(scene(start));
  assert.deepEqual(placeOf(battle, "d1"), fromOffset(3, 3));
  assert.deepEqual(placeOf(battle, "d2"), fromOffset(4, 2));
  assert.deepEqual(placeOf(battle, "a1"), fromOffset(3, 1));
  assert.deepEqual(placeOf(battle, "d3"), fromOffset(2, 1));
});

test("over an edge they are lost, on wires they pay, against a wall they stay", () => {
  const start = () => battleOf([at("welder", 2, 2)], [at("welder", 4, 2), at("welder", 6, 2)], {}, deck);
  const lost = checked(scene(start(), { ground: { [key(3, 3)]: "shaft" } }));
  assert.equal(findSquad(lost, "d1")?.health, 0);
  const hurt = checked(scene(start(), { ground: { [key(3, 3)]: "wires" } }));
  assert.equal(findSquad(hurt, "d1")?.health, 16);
  const walled = scene(start(), { things: { [key(3, 3)]: "slab" } });
  assert.equal(refusal(walled, turn), "noEffect");
});

test("whoever turns it pays once for the ground, and does not throw themselves over an edge", () => {
  const start = () => battleOf([at("welder", 2, 2)], [at("welder", 4, 2)], {}, deck);
  const burnt = checked(scene(start(), { ground: { [key(2, 1)]: "wires" } }));
  assert.equal(findSquad(burnt, "a1")?.health, 16);
  assert.equal(refusal(scene(start(), { ground: { [key(2, 1)]: "shaft" } }), turn), "noRoom");
});

test("not from afar, and not only to walk", () => {
  const alone = battleOf([at("welder", 2, 2)], [at("welder", 6, 2)], {}, deck);
  assert.equal(refusal(scene(alone), turn), "noEffect");
  const far = battleOf([at("slinger", 1, 2)], [at("welder", 4, 2)], {}, deck);
  assert.equal(refusal(scene(far), turn), "outOfRange");
});
