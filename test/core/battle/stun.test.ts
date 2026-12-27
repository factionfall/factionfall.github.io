// Stunned: the next turn is lost (GAME_DESIGN §6). Never twice in a row, and never somebody who is steady.
import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseBattleCommand } from "../../../src/ai/battle/choose.ts";
import { apply } from "../../../src/core/apply.ts";
import { findSquad, type Squad } from "../../../src/core/battle/state.ts";
import { type BattleEvent, battleEvents, type Command } from "../../../src/core/commands.ts";
import { fromOffset } from "../../../src/core/hex.ts";
import type { GameState } from "../../../src/core/state.ts";
import type { UnitDef } from "../../../src/story/types.ts";
import { at, battleOf, board, rules as mini } from "../../fixtures/battle.ts";

const plain = { health: 40, attack: 10, armour: 0, speed: 2, initiative: 9, range: 1 };
const abilities = [{ use: "stun", range: 2, reload: 3 }] as const;
const units: UnitDef[] = [
  { ...plain, id: "hammer", abilities },
  { ...plain, id: "brute", attack: 24, initiative: 5 },
  { ...plain, id: "weakling", attack: 4, initiative: 4 },
  { ...plain, id: "rock", initiative: 5, steady: true },
  { ...plain, id: "early", initiative: 12 },
];
const rules = { ...mini, units: [...mini.units, ...units] };
const ground = { rules, board, attacker: "amber", defender: "violet" };
type Places = Parameters<typeof battleOf>[0];
const battle = (own: Places, foes: Places, change: Readonly<Record<string, Partial<Squad>>> = {}) =>
  battleOf(own, foes, change, ground);

const stun = (squad: string, column: number, row: number): Command => ({
  ...{ type: "useAbility", squad, ability: 0, target: fromOffset(column, row) },
});
const end = (squad: string): Command => ({ type: "endTurn", squad });
const wait = (squad: string): Command => ({ type: "wait", squad });
/** One command after the other, with the events of the last one. */
function run(start: GameState, ...commands: readonly Command[]) {
  let [state, events]: [GameState, readonly BattleEvent[]] = [start, []];
  for (const command of commands) {
    const result = apply(rules, state, command);
    assert.ok(result.ok, result.ok ? "" : result.reason);
    [state, events] = [result.state, battleEvents(result.events)];
  }
  return { state, events, squad: (id: string) => state.battle && findSquad(state.battle, id) };
}
function refusal(state: GameState, command: Command) {
  const result = apply(rules, state, command);
  return result.ok ? null : result.reason;
}

test("whoever is stunned loses the next turn, and only that one", () => {
  const start = battle([at("hammer", 1, 2)], [at("brute", 3, 2), at("weakling", 4, 4)]);
  const { state, events, squad } = run(start, stun("a1", 3, 2));
  assert.deepEqual(events, [
    { type: "squadStunned", squad: "a1", target: "d1" },
    { type: "turnStarted", squad: "d1" },
    { type: "turnLost", squad: "d1" },
    { type: "turnStarted", squad: "d2" },
  ]);
  assert.partialDeepStrictEqual(squad("d1"), { stun: "over", acted: true, defending: false });
  const next = run(state, end("d2"), end("a1"));
  assert.equal(next.state.battle?.active, "d1");
  assert.equal(next.squad("d1")?.stun, null);
});

test("whoever has had their turn already loses that of the next round", () => {
  const start = battle([at("hammer", 1, 2)], [at("early", 3, 2)]);
  const { state, events } = run(start, end("d1"), stun("a1", 3, 2));
  assert.deepEqual(
    events.map(({ type }) => type),
    ["squadStunned", "roundStarted", "turnStarted", "turnLost", "turnStarted"],
  );
  assert.equal(state.battle?.active, "a1");
});

test("whoever has put off their turn loses just that one, and poison counts once", () => {
  const poison = { damage: 4, turns: 3 };
  const start = battle([at("hammer", 1, 2)], [at("early", 3, 2)], { d1: { poison } });
  const { state, squad } = run(start, wait("d1"), stun("a1", 3, 2));
  assert.equal(state.battle?.round, 2);
  assert.equal(state.battle?.active, "d1");
  // Set by the fixture before its first turn: only the one of round 2 has begun with poison
  assert.partialDeepStrictEqual(squad("d1"), { health: 36, poison: { damage: 4, turns: 2 }, stun: null });
});

test("a lost turn still begins and ends: poison works, abilities reload, nobody defends any more", () => {
  const change = { d1: { poison: { damage: 40, turns: 1 }, defending: true } };
  const start = battle([at("hammer", 1, 2)], [at("brute", 3, 2), at("weakling", 4, 4)], change);
  const dead = run(start, stun("a1", 3, 2));
  assert.equal(dead.squad("d1")?.health, 0);
  assert.ok(!dead.events.some(({ type }) => type === "turnLost"));

  const reloading = battle([at("hammer", 1, 2)], [at("hammer", 3, 2), at("weakling", 4, 4)], {
    d1: { reload: [3], defending: true },
  });
  assert.partialDeepStrictEqual(run(reloading, stun("a1", 3, 2)).squad("d1"), {
    reload: [2],
    defending: false,
  });
});

test("never twice in a row: not while it lasts, and not before the next turn has begun", () => {
  const pair = [at("hammer", 1, 2), at("hammer", 2, 1)];
  const start = battle(pair, [at("brute", 3, 2), at("weakling", 4, 4)]);
  const { state } = run(start, stun("a1", 3, 2));
  assert.equal(refusal(state, stun("a2", 3, 2)), "noEffect");
  const over = run(start, end("a1"), stun("a2", 3, 2), end("d2"));
  assert.equal(over.squad("d1")?.stun, "over");
  assert.equal(refusal(over.state, stun("a1", 3, 2)), "noEffect");
});

test("somebody from an older save, whose unit has learned to stun since, has to reload as well", () => {
  const start = battle([at("hammer", 1, 2)], [at("brute", 3, 2), at("weakling", 4, 4)], {
    a1: { reload: [] },
  });
  assert.deepEqual(run(start, stun("a1", 3, 2)).squad("a1")?.reload, [4]);
});

test("no friend, nobody steady, nobody too far away", () => {
  const start = battle([at("hammer", 1, 2), at("brute", 0, 2)], [at("rock", 2, 2), at("weakling", 4, 4)]);
  assert.equal(refusal(start, stun("a1", 0, 2)), "noTarget");
  assert.equal(refusal(start, stun("a1", 1, 2)), "noTarget");
  assert.equal(refusal(start, stun("a1", 2, 2)), "steady");
  assert.equal(refusal(start, stun("a1", 4, 4)), "outOfRange");
});

test("whoever is stunned strikes back as always", () => {
  const start = battle([at("hammer", 2, 2), at("weakling", 2, 1)], [at("early", 3, 2)], {
    d1: { stun: "coming" },
  });
  const { events } = run(
    { ...start, battle: start.battle && { ...start.battle, active: "a1" } },
    {
      ...{ type: "attack", squad: "a1", target: "d1" },
    },
  );
  assert.ok(events.some((event) => event.type === "squadHit" && event.counter));
});

test("the AI stuns whoever hits hardest", () => {
  const start = battle([at("hammer", 1, 2)], [at("weakling", 2, 1), at("brute", 3, 2)]);
  assert.ok(start.battle);
  // It has moved already, or it would rather keep out of reach
  const { battle: now, random } = { ...start, battle: { ...start.battle, moved: true } };
  const command = chooseBattleCommand(rules, now, { budget: 2000, mistakes: 0, ahead: 1 }, random);
  assert.partialDeepStrictEqual(command, { type: "useAbility", target: fromOffset(3, 2) });
});
