// Seesaws (GAME_DESIGN §6). The rocker of `mini` throws 3 hexes far. Its ends are 3,2 and 4,2.
import assert from "node:assert/strict";
import { test } from "node:test";
import { drawBoard } from "../../../src/core/battle/board.ts";
import { otherEnd } from "../../../src/core/battle/seesaw.ts";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, rules } from "../../fixtures/battle.ts";

const park: Ground = {
  rules,
  board: readMap({
    id: "park",
    legend: { d: "deck", r: "rocker", s: "shaft" },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 r0 r0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
    ],
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row: number) => hexKey(fromOffset(column, row));
const step: Command = { type: "moveSquad", squad: "a1", to: fromOffset(3, 2) };
const start = (...foes: ReturnType<typeof at>[]) => battleOf([at("slinger", 2, 2)], foes, {}, park);

function changed(
  state: GameState,
  ground: Readonly<Record<string, string>>,
  more: Partial<BattleState> = {},
) {
  assert.ok(state.battle);
  const board = { ...state.battle.board };
  for (const [on, terrain] of Object.entries(ground)) {
    const field = board[on as keyof typeof board];
    assert.ok(field);
    board[on as keyof typeof board] = { ...field, terrain };
  }
  return { ...state, battle: { ...state.battle, ...more, board } };
}

/** What the display makes of the events has to be what has happened. */
function checked(state: GameState, command: Command) {
  assert.ok(state.battle);
  const { battle, events } = play(state, command);
  const shown = events.reduce(afterEvent, state.battle);
  const places = ({ squads }: BattleState) => squads.map(({ hex, health }) => [hexKey(hex), health]);
  assert.deepEqual(places(shown), places(battle));
  return { battle, events, placeOf: (id: string) => hexKey(findSquad(battle, id)?.hex ?? { q: 99, r: 99 }) };
}

test("whoever steps onto one end throws whoever stands on the other, away from them, and can still act", () => {
  const { battle, placeOf } = checked(start(at("welder", 4, 2)), step);
  assert.equal(placeOf("d1"), key(7, 2));
  assert.equal(findSquad(battle, "d1")?.health, 20);
  assert.equal(battle.active, "a1");
});

test("they fly over others, and land nearer where there is no room", () => {
  const { placeOf } = checked(start(at("welder", 4, 2), at("welder", 7, 2), at("welder", 5, 2)), step);
  assert.equal(placeOf("d1"), key(6, 2));
});

test("over a hole they are lost, and with the last one the battle is over", () => {
  const { battle } = checked(changed(start(at("welder", 4, 2)), { [key(7, 2)]: "shaft" }), step);
  assert.equal(findSquad(battle, "d1")?.health, 0);
  assert.equal(battle.winner, "attacker");
});

test("whoever has waited there flies as well, though ending a turn is defending", () => {
  const state = start(at("welder", 4, 2));
  assert.ok(state.battle);
  const squads = state.battle.squads.map((one) => (one.id === "d1" ? { ...one, defending: true } : one));
  assert.equal(checked(changed(state, {}, { squads }), step).placeOf("d1"), key(7, 2));
});

test("only whoever is steady stays", () => {
  assert.equal(checked(start(at("hulk", 4, 2)), step).placeOf("d1"), key(4, 2));
});

test("with nobody on the other end nothing happens, and passing by does nothing", () => {
  const { events } = checked(start(at("welder", 8, 4)), step);
  assert.deepEqual(
    events.map(({ type }) => type),
    ["squadMoved"],
  );
});

test("whoever is shoved onto one end throws somebody as well", () => {
  // The winch pushes the first welder by two hexes, onto the end, and the other one flies
  const state = battleOf([at("winch", 0, 2)], [at("welder", 1, 2), at("welder", 4, 2)], {}, park);
  const push: Command = { type: "useAbility", squad: "a1", ability: 1, target: fromOffset(1, 2) };
  const { placeOf } = checked(state, push);
  assert.equal(placeOf("d1"), key(3, 2));
  assert.equal(placeOf("d2"), key(7, 2));
});

test("whoever lands on another seesaw throws nobody off it: this could go on forever", () => {
  const state = changed(start(at("welder", 4, 2), at("welder", 8, 2)), {
    [key(7, 2)]: "rocker",
    [key(8, 2)]: "rocker",
  });
  const { placeOf } = checked(state, step);
  assert.equal(placeOf("d1"), key(7, 2));
  assert.equal(placeOf("d2"), key(8, 2));
});

test("on a drawn board every end has exactly one other", () => {
  const def = {
    ...{ id: "park", columns: 14, rows: 10, ground: "deck" },
    features: [{ terrain: "rocker", count: [3, 3], size: [2, 2], columns: [3, 6], apart: true }] as const,
  };
  for (let seed = 0; seed < 30; seed++) {
    const { board } = drawBoard(rules, def, seed);
    const state = { board: Object.fromEntries(board) } as unknown as BattleState;
    const ends = [...board.values()].filter(({ terrain }) => terrain === "rocker");
    assert.equal(ends.length, 12);
    for (const { hex } of ends) {
      const other = otherEnd(rules, state, hex);
      assert.ok(other);
      assert.deepEqual(otherEnd(rules, state, other), hex);
    }
  }
});
