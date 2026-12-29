// Avalanches (GAME_DESIGN §6). The heap of `mini` slips 3 hexes to the east with harm 4, leaves deck and buries everything under rubble.
import assert from "node:assert/strict";
import { test } from "node:test";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, rules } from "../../fixtures/battle.ts";

const yard = (row: string): Ground => ({
  rules,
  board: readMap({
    id: "scrapyard",
    legend: { d: "deck", h: "heap", s: "shaft", b: "bulkhead" },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      row,
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
    ],
  }),
  attacker: "amber",
  defender: "violet",
});
const OPEN = yard("d0 d0 h0 h0 d0 d0 d0 d0 d0");
const key = (column: number, row: number) => hexKey(fromOffset(column, row));
/** Beside the slope, and nobody else near. */
const horn = fromOffset(2, 1);
const strike: Command = { type: "hitObstacle", squad: "a1", target: horn };

function start(
  foes: readonly ReturnType<typeof at>[],
  {
    ground = OPEN,
    obstacles = {},
    change = {},
  }: {
    ground?: Ground;
    obstacles?: BattleState["obstacles"];
    change?: Parameters<typeof battleOf>[2];
  } = {},
): GameState {
  const state = battleOf([at("welder", 2, 0)], foes, change, ground);
  assert.ok(state.battle);
  return {
    ...state,
    battle: { ...state.battle, obstacles: { [hexKey(horn)]: "klaxon", ...obstacles } },
  };
}

/** What the display makes of the events has to be what has happened. */
function checked(state: GameState, command: Command = strike) {
  assert.ok(state.battle);
  const { battle, events } = play(state, command);
  const shown = events.reduce(afterEvent, state.battle);
  const seen = ({ squads, board, obstacles, fires }: BattleState) => [
    squads.map(({ hex, health }) => [hexKey(hex), health]),
    ...[board, obstacles, fires],
  ];
  assert.deepEqual(seen(shown), seen(battle));
  const placeOf = (id: string) => hexKey(findSquad(battle, id)?.hex ?? { q: 99, r: 99 });
  return { battle, events, placeOf, types: events.map(({ type }) => type) };
}
const row = ({ board }: BattleState) =>
  Array.from({ length: 9 }, (_, column) => board[key(column, 2)]?.terrain);

test("a noise beside it brings all of it down, and what lies below is buried", () => {
  const { battle, types } = checked(start([at("welder", 8, 4)]));
  assert.deepEqual(row(battle), [
    ...["deck", "deck", "deck", "deck"],
    ...["rubble", "rubble", "rubble", "deck", "deck"],
  ]);
  assert.equal(types.filter((type) => type === "snowSlid").length, 1);
});

test("whoever stands below it is hurt and taken along to the end of it", () => {
  const { battle, placeOf } = checked(start([at("welder", 5, 2), at("welder", 8, 4)]));
  assert.equal(placeOf("d1"), key(6, 2));
  assert.equal(findSquad(battle, "d1")?.health, 16);
});

test("whoever defends is hurt but stays", () => {
  const { battle, placeOf } = checked(
    start([at("welder", 5, 2), at("welder", 8, 4)], { change: { d1: { defending: true } } }),
  );
  assert.equal(placeOf("d1"), key(5, 2));
  assert.equal(findSquad(battle, "d1")?.health, 16);
});

test("it goes on until an edge, and over it with whoever is in it", () => {
  const ground = yard("d0 d0 h0 h0 d0 d0 s0 d0 d0");
  const { battle } = checked(start([at("welder", 5, 2), at("welder", 8, 4)], { ground }));
  assert.equal(findSquad(battle, "d1")?.health, 0);
  assert.equal(row(battle)[5], "rubble");
  assert.equal(row(battle)[6], "shaft");
});

test("it stops where nobody can stand, and leaves what stands around where it is", () => {
  const ground = yard("d0 d0 h0 h0 d0 b0 d0 d0 d0");
  const after = checked(start([at("welder", 8, 4)], { ground, obstacles: { [key(4, 2)]: "slab" } })).battle;
  assert.deepEqual(row(after).slice(4, 6), ["deck", "bulkhead"]);
  assert.equal(after.obstacles[key(4, 2)], "slab");
});

test("a blast does it as well, and what only pulls does not", () => {
  const drum = { [hexKey(horn)]: "drum" };
  // Kicked away from the slope it goes off elsewhere: shot at from afar it is loud here
  const state = battleOf([at("slinger", 5, 0)], [at("welder", 8, 4)], {}, OPEN);
  assert.ok(state.battle);
  const loud = checked({ ...state, battle: { ...state.battle, obstacles: drum } });
  assert.ok(loud.types.includes("snowSlid"));
  const quiet = checked(
    start([at("welder", 5, 1), at("welder", 8, 4)], { obstacles: { [hexKey(horn)]: "winder" } }),
  );
  assert.ok(!quiet.types.includes("snowSlid"));
});
