// Gongs (GAME_DESIGN §6). That of `mini`: the klaxon pushes everybody up to 2 hexes around it 2 hexes away, once.
import assert from "node:assert/strict";
import { test } from "node:test";
import { legalBattleCommands } from "../../../src/core/battle/apply.ts";
import { findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, refusal, rules } from "../../fixtures/battle.ts";

/** Nine by five hexes of flat deck. */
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
const strike = (squad: string): Command => ({ type: "hitObstacle", squad, target: fromOffset(3, 2) });
const KLAXON = { [key(3, 2)]: "klaxon" };

function withThings(start: GameState, things: Readonly<Record<string, string>>): GameState {
  assert.ok(start.battle);
  return { ...start, battle: { ...start.battle, obstacles: things } };
}

test("everybody around flies away from it, friend and foe, only whoever strikes it stays", () => {
  const start = withThings(
    battleOf(
      [at("welder", 2, 2), at("welder", 1, 2)],
      [at("welder", 4, 2), at("welder", 6, 2)],
      { a2: { acted: true } },
      deck,
    ),
    KLAXON,
  );
  assert.ok(start.battle);
  const { battle, events } = play(start, strike("a1"));
  const places = ["a1", "a2", "d1", "d2"].map((id) => findSquad(battle, id)?.hex);
  // The second one is at the edge after one hex. The last one is out of reach and in the way
  assert.deepEqual(places, [fromOffset(2, 2), fromOffset(0, 2), fromOffset(5, 2), fromOffset(6, 2)]);
  assert.deepEqual(battle.obstacles, { [key(3, 2)]: "klaxon-broken" });
  const [first] = events;
  assert.ok(first?.type === "boomSounded");
  assert.deepEqual(afterEvent(start.battle, first).obstacles, battle.obstacles);
});

test("the outer ones make room for the inner ones", () => {
  const start = withThings(
    battleOf([at("welder", 2, 2)], [at("welder", 4, 2), at("welder", 5, 2)], {}, deck),
    KLAXON,
  );
  const { battle } = play(start, strike("a1"));
  assert.deepEqual(findSquad(battle, "d1")?.hex, fromOffset(6, 2));
  assert.deepEqual(findSquad(battle, "d2")?.hex, fromOffset(7, 2));
});

test("whoever defends stays, and without anybody to push it is not struck", () => {
  const defends = battleOf([at("welder", 2, 2)], [at("welder", 4, 2)], { d1: { defending: true } }, deck);
  assert.equal(refusal(withThings(defends, KLAXON), strike("a1")), "noEffect");
  const far = withThings(battleOf([at("slinger", 1, 2)], [at("welder", 4, 2)], {}, deck), KLAXON);
  assert.equal(refusal(far, strike("a1")), "outOfRange");
  const broken = withThings(battleOf([at("welder", 2, 2)], [at("welder", 4, 2)], {}, deck), {
    [key(3, 2)]: "klaxon-broken",
  });
  assert.equal(refusal(broken, strike("a1")), "noEffect");
  assert.ok(broken.battle);
  assert.ok(!legalBattleCommands(rules, broken.battle).some(({ type }) => type === "hitObstacle"));
});

test("over the edge nobody comes back", () => {
  const start = withThings(battleOf([at("welder", 2, 2)], [at("welder", 4, 2)], {}, deck), KLAXON);
  assert.ok(start.battle);
  const field = start.battle.board[key(6, 2)];
  assert.ok(field);
  const board = { ...start.battle.board, [key(6, 2)]: { ...field, terrain: "shaft" } };
  const { battle } = play({ ...start, battle: { ...start.battle, board } }, strike("a1"));
  assert.equal(findSquad(battle, "d1")?.health, 0);
});

const WINDER = { [key(3, 2)]: "winder" };

test("a lodestone draws everybody closer, the inner ones first, and stops them beside it", () => {
  const start = withThings(
    battleOf(
      [at("welder", 2, 2), at("welder", 1, 2)],
      [at("welder", 5, 2), at("welder", 6, 2), at("welder", 7, 2)],
      {},
      deck,
    ),
    WINDER,
  );
  assert.ok(start.battle);
  const { battle, events } = play(start, strike("a1"));
  const places = ["a1", "a2", "d1", "d2", "d3"].map((id) => findSquad(battle, id)?.hex);
  // The own one behind whoever wakes it has no room, and the last one is out of reach
  const expected = [fromOffset(2, 2), fromOffset(1, 2), fromOffset(4, 2), fromOffset(5, 2), fromOffset(7, 2)];
  assert.deepEqual(places, expected);
  const [first] = events;
  assert.ok(first?.type === "boomSounded" && first.pulls);
  assert.deepEqual(afterEvent(start.battle, first).obstacles, { [key(3, 2)]: "winder-spent" });
});

test("a hole on the way to a lodestone swallows whoever is drawn over it, and defending helps", () => {
  const over = (defending: boolean) => {
    const start = withThings(
      battleOf([at("welder", 2, 2)], [at("welder", 6, 2)], { d1: { defending } }, deck),
      WINDER,
    );
    assert.ok(start.battle);
    const field = start.battle.board[key(5, 2)];
    assert.ok(field);
    const board = { ...start.battle.board, [key(5, 2)]: { ...field, terrain: "shaft" } };
    return { ...start, battle: { ...start.battle, board } };
  };
  assert.equal(findSquad(play(over(false), strike("a1")).battle, "d1")?.health, 0);
  assert.equal(refusal(over(true), strike("a1")), "noEffect");
});
