// Ground with a gift (GAME_DESIGN §6). Of `mini`: a charger gives a shield of 6, a dynamo doubles the next attack, once, and then it is deck.
import assert from "node:assert/strict";
import { test } from "node:test";
import { findSquad, type Squad } from "../../../src/core/battle/state.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import type { GameState } from "../../../src/core/state.ts";
import { at, battleOf, play } from "../../fixtures/battle.ts";

const HERE = hexKey(fromOffset(1, 0));
const end = (squad: string) => ({ type: "endTurn", squad }) as const;
const go = { type: "moveSquad", squad: "a1", to: fromOffset(1, 0) } as const;

function on(terrain: string, change: Partial<Squad> = {}): GameState {
  const state = battleOf([at("welder", 0, 0)], [at("welder", 4, 4)], { a1: change });
  assert.ok(state.battle);
  const field = { hex: fromOffset(1, 0), terrain, height: 0 };
  return { ...state, battle: { ...state.battle, board: { ...state.battle.board, [HERE]: field } } };
}

test("whoever ends a turn there takes the gift along, and then it is gone", () => {
  const { battle, events } = play(on("charger"), go, end("a1"));
  assert.deepEqual(events.slice(1), [
    { type: "squadShielded", squad: "a1", target: "a1", shield: 6 },
    { type: "terrainChanged", squad: "a1", hex: fromOffset(1, 0), from: "charger", to: "deck" },
    { type: "turnStarted", squad: "d1" },
  ]);
  assert.equal(findSquad(battle, "a1")?.shield, 6);
  assert.equal(battle.board[HERE]?.terrain, "deck");
});

test("strength is there with the next turn", () => {
  const { battle } = play(on("dynamo"), go, end("a1"));
  assert.equal(findSquad(battle, "a1")?.boost, 100);
});

test("it stays for whoever has no use for it, and while it burns", () => {
  assert.equal(play(on("charger", { shield: 6 }), go, end("a1")).battle.board[HERE]?.terrain, "charger");
  assert.equal(play(on("dynamo", { boost: 100 }), go, end("a1")).battle.board[HERE]?.terrain, "dynamo");
  const start = on("charger");
  assert.ok(start.battle);
  const burning = { ...start, battle: { ...start.battle, fires: { [HERE]: { harm: 3, until: 5 } } } };
  const { battle } = play(burning, go, end("a1"));
  assert.equal(findSquad(battle, "a1")?.health, 17);
  assert.equal(battle.board[HERE]?.terrain, "charger");
});
