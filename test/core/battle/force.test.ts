// What fighters who have become one can do (GAME_DESIGN §6): rouse somebody, ward off blows, gather force.
import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseBattleCommand } from "../../../src/ai/battle/choose.ts";
import { apply } from "../../../src/core/apply.ts";
import { forceOf } from "../../../src/core/battle/force.ts";
import { findSquad, type Squad } from "../../../src/core/battle/state.ts";
import { type BattleEvent, battleEvents, type Command } from "../../../src/core/commands.ts";
import { fromOffset } from "../../../src/core/hex.ts";
import type { GameState } from "../../../src/core/state.ts";
import type { UnitDef } from "../../../src/story/types.ts";
import { at, battleOf, board, rules as mini } from "../../fixtures/battle.ts";

const plain = { health: 40, attack: 10, armour: 0, speed: 2, initiative: 9, range: 1 };
const units: UnitDef[] = [
  { ...plain, id: "drummer", range: 2, abilities: [{ use: "rouse", percent: 100, reload: 2 }] },
  { ...plain, id: "wall", abilities: [{ use: "ward", range: 1, hits: 2, reload: 3 }] },
  { ...plain, id: "ram", charge: { turns: 2, percent: 200 } },
  { ...plain, id: "giant", attack: 24 },
  { ...plain, id: "dummy", initiative: 1 },
  { ...plain, id: "bomber", abilities: [{ use: "blast", range: 3, radius: 1, attack: 10 }] },
];
const rules = { ...mini, units: [...mini.units, ...units] };
const ground = { rules, board, attacker: "amber", defender: "violet" };
type Places = Parameters<typeof battleOf>[0];
const battle = (own: Places, foes: Places, change: Readonly<Record<string, Partial<Squad>>> = {}) =>
  battleOf(own, foes, change, ground);

const use = (squad: string, column: number, row: number): Command => ({
  ...{ type: "useAbility", squad, ability: 0, target: fromOffset(column, row) },
});
const attack = (squad: string, target: string): Command => ({ type: "attack", squad, target });
const end = (squad: string): Command => ({ type: "endTurn", squad });
const hits = (events: readonly BattleEvent[]) =>
  events.flatMap((event) => (event.type === "squadHit" ? [event.damage] : []));
/** One command after the other. */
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

test("rouse: the next attack of somebody else is twice as hard, and only that one", () => {
  const start = battle([at("drummer", 0, 2), at("welder", 1, 2)], [at("dummy", 2, 2)]);
  const roused = run(start, use("a1", 1, 2));
  assert.deepEqual(roused.events[0], { type: "squadRoused", squad: "a1", target: "a2", percent: 100 });
  assert.equal(roused.squad("a2")?.boost, 100);
  const first = run(roused.state, attack("a2", "d1"));
  // Welder: attack 9, so 18. The answer is an ordinary one: 10, less 3 of armour, from a little higher up
  assert.deepEqual(hits(first.events), [18, 8]);
  assert.equal(first.squad("a2")?.boost, 0);
});

test("rouse: not oneself, not an enemy, not twice", () => {
  const start = battle([at("drummer", 0, 2), at("welder", 1, 2)], [at("dummy", 2, 2)]);
  assert.equal(refusal(start, use("a1", 0, 2)), "noTarget");
  assert.equal(refusal(start, use("a1", 2, 2)), "noTarget");
  const again = battle([at("drummer", 0, 2), at("welder", 1, 2)], [at("dummy", 2, 2)], {
    a2: { boost: 100 },
  });
  assert.equal(refusal(again, use("a1", 1, 2)), "noEffect");
});

test("an answer neither uses the force up nor has any", () => {
  const start = battle([at("ram", 1, 2)], [at("dummy", 2, 2)], { d1: { boost: 100 } });
  const { events, squad } = run(start, attack("a1", "d1"));
  // From a little higher up
  assert.deepEqual(hits(events), [10, 11]);
  assert.equal(squad("d1")?.boost, 100);
});

test("ward: so many blows do nothing at all, whether attack, answer or blast", () => {
  const start = battle([at("wall", 1, 2)], [at("dummy", 2, 2)]);
  const warded = run(start, use("a1", 1, 2));
  assert.deepEqual(warded.events[0], { type: "squadWarded", squad: "a1", target: "a1", hits: 2 });
  const struck = run(warded.state, attack("d1", "a1"));
  const [blow, answer] = struck.events;
  assert.partialDeepStrictEqual(blow, { type: "squadHit", damage: 0, absorbed: 0, health: 40, warded: true });
  assert.partialDeepStrictEqual(answer, { type: "squadHit", damage: 10, counter: true });
  assert.equal(struck.squad("a1")?.ward, 1);

  const blown = battle([at("bomber", 0, 2)], [at("dummy", 2, 2)], { d1: { ward: 1 } });
  const after = run(blown, use("a1", 2, 2));
  assert.deepEqual(hits(after.events), [0]);
  assert.equal(after.squad("d1")?.ward, 0);
});

test("ward: does not add up, and is no help against poison", () => {
  const full = battle([at("wall", 1, 2)], [at("dummy", 2, 2)], { a1: { ward: 2 } });
  assert.equal(refusal(full, use("a1", 1, 2)), "noEffect");
  const poison = { damage: 4, turns: 1 };
  const start = battle([at("wall", 1, 2)], [at("dummy", 4, 2)], { d1: { ward: 2, poison } });
  const { squad } = run(start, end("a1"));
  assert.partialDeepStrictEqual(squad("d1"), { health: 36, ward: 2 });
});

test("charge: grows with each own turn, stays until the blow, then begins anew", () => {
  const start = battle([at("ram", 1, 2)], [at("dummy", 2, 2)]);
  assert.equal(start.battle?.squads[0]?.charge, 1, "the first turn has begun already");
  const early = run(start, attack("a1", "d1"));
  assert.equal(hits(early.events)[0], 10, "not ready yet");
  // Too early uses nothing up
  const ready = run(early.state, end("d1"));
  assert.equal(ready.squad("a1")?.charge, 2);
  const later = run(ready.state, end("a1"), end("d1"));
  assert.equal(later.squad("a1")?.charge, 2, "no more than that");
  // Three times as much
  const blow = run(battle([at("ram", 1, 2)], [at("dummy", 2, 2)], { a1: { charge: 2 } }), attack("a1", "d1"));
  assert.equal(hits(blow.events)[0], 30);
  assert.equal(blow.squad("a1")?.charge, 0);
});

test("whoever waits gathers nothing twice", () => {
  const start = battle([at("ram", 0, 2), at("dummy", 0, 0)], [at("dummy", 4, 2)]);
  const waited = run(start, { type: "wait", squad: "a1" }, end("a2"), end("d1"));
  assert.equal(waited.state.battle?.active, "a1");
  assert.equal(waited.squad("a1")?.charge, 1);
});

test("both together are added, not multiplied", () => {
  const start = battle([at("ram", 1, 2)], [at("dummy", 2, 2)], { a1: { charge: 2, boost: 100 } });
  const [ram] = start.battle?.squads ?? [];
  assert.ok(ram);
  assert.equal(forceOf(rules, ram), 300);
  assert.equal(hits(run(start, attack("a1", "d1")).events)[0], 40);
});

test("the AI rouses whoever stands before an enemy, and does not waste a charge on a warded one", () => {
  /** The action of its turn, after the move if it wants to go somewhere first. */
  const think = (state: GameState): Command => {
    assert.ok(state.battle);
    const skill = { budget: 4000, mistakes: 0 };
    const command = chooseBattleCommand(rules, state.battle, skill, state.random);
    return command.type === "moveSquad" ? think(run(state, command).state) : command;
  };
  const rousing = battle([at("drummer", 0, 2), at("giant", 1, 2)], [at("dummy", 2, 2)]);
  assert.partialDeepStrictEqual(think(rousing), { type: "useAbility", target: fromOffset(1, 2) });
  const loaded = battle([at("ram", 1, 2)], [at("dummy", 2, 2), at("dummy", 0, 2)], {
    ...{ a1: { charge: 2 }, d1: { ward: 3 } },
  });
  assert.deepEqual(think(loaded), attack("a1", "d2"));
});
