// Squads who change sides (GAME_DESIGN §6). Hangar of `mini`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { findSquad } from "../../../src/core/battle/state.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, play } from "../../fixtures/battle.ts";

const end = (squad: string) => ({ type: "endTurn", squad }) as const;

function withTurncoats(state: GameState, squads: readonly string[], round = 2): GameState {
  assert.ok(state.battle);
  return { ...state, battle: { ...state.battle, turncoats: { round, squads } } };
}
const three = (change = {}) =>
  battleOf([at("welder", 0, 0)], [at("welder", 4, 4), at("welder", 4, 0)], change);

test("they fight for the others as soon as the round begins, where they stand and as they are", () => {
  const state = withTurncoats(three({ d1: { health: 7 } }), ["d1"]);
  const { battle, events } = play(state, end("a1"), end("d1"), end("d2"));
  const [turned] = events.filter(({ type }) => type === "squadsTurned");
  assert.deepEqual(turned, { type: "squadsTurned", squads: ["d1"], side: "attacker" });
  const one = findSquad(battle, "d1");
  assert.deepEqual([one?.side, one?.health], ["attacker", 7]);
  assert.equal(findSquad(battle, "d2")?.side, "defender");
  assert.equal(battle.winner, null);
  assert.ok(turned && state.battle);
  assert.equal(findSquad(afterEvent(state.battle, turned), "d1")?.side, "attacker", "the display knows too");
});

test("nobody changes sides after they have fallen, nor twice", () => {
  const fallen = withTurncoats(three({ d1: { health: 0 } }), ["d1"]);
  const { events } = play(fallen, end("a1"), end("d2"));
  assert.ok(!events.some(({ type }) => type === "squadsTurned"));
  const once = play(withTurncoats(three(), ["d1"]), end("a1"), end("d1"), end("d2"));
  let again = once;
  while (again.battle.round === 2) again = play(again.state, end(again.battle.active));
  assert.equal(findSquad(again.battle, "d1")?.side, "attacker");
});

test("the battle is won if nobody else is left on their side", () => {
  const state = withTurncoats(three({ d2: { health: 0 } }), ["d1"]);
  const { battle, events } = play(state, end("a1"), end("d1"));
  assert.equal(battle.winner, "attacker");
  assert.equal(events.at(-1)?.type, "battleEnded");
});
