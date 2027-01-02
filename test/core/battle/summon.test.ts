// Bringing others onto the board (GAME_DESIGN §6): the fallen, each of them once, or somebody who goes with whoever has called.
import assert from "node:assert/strict";
import { test } from "node:test";
import { apply, legalCommands } from "../../../src/core/apply.ts";
import type { Squad } from "../../../src/core/battle/state.ts";
import { graves } from "../../../src/core/battle/summon.ts";
import { type BattleEvent, battleEvents, type Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import type { GameState } from "../../../src/core/state.ts";
import type { UnitDef } from "../../../src/story/types.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, board, rules as mini } from "../../fixtures/battle.ts";

const plain = { health: 40, attack: 10, armour: 0, speed: 3, initiative: 9, range: 1 };
const units: UnitDef[] = [
  { ...plain, id: "raiser", abilities: [{ use: "summon", unit: "bones", fallen: true, range: 3 }] },
  { ...plain, id: "caller", abilities: [{ use: "summon", unit: "imp", range: 1, reload: 1 }] },
  { ...plain, id: "bones", health: 6, initiative: 2 },
  { ...plain, id: "imp", health: 8, initiative: 3 },
  { ...plain, id: "foe", attack: 50, initiative: 5 },
];
const rules = { ...mini, units: [...mini.units, ...units] };
const ground = { rules, board, attacker: "amber", defender: "violet" };
type Places = Parameters<typeof battleOf>[0];
const battle = (own: Places, foes: Places, change: Readonly<Record<string, Partial<Squad>>> = {}) =>
  battleOf(own, foes, change, ground);
const summon = (column: number, row: number, squad = "a1"): Command => ({
  ...{ type: "useAbility", squad, ability: 0, target: fromOffset(column, row) },
});
const end = (squad: string): Command => ({ type: "endTurn", squad });
function run(start: GameState, ...commands: readonly Command[]) {
  let [state, events]: [GameState, readonly BattleEvent[]] = [start, []];
  for (const command of commands) {
    const result = apply(rules, state, command);
    assert.ok(result.ok, result.ok ? "" : result.reason);
    [state, events] = [result.state, battleEvents(result.events)];
  }
  assert.ok(state.battle);
  return { state, events, battle: state.battle };
}
const refusal = (state: GameState, command: Command) => {
  const result = apply(rules, state, command);
  return result.ok ? null : result.reason;
};

test("one of the fallen stands up where it fell, friend or foe, for whoever has raised it", () => {
  const fallen = { a2: { health: 0 }, d2: { health: 0 } };
  const start = battle(
    [at("raiser", 0, 2), at("welder", 1, 2)],
    [at("foe", 4, 2), at("welder", 2, 2)],
    fallen,
  );
  for (const [column, of] of [
    [1, "a2"],
    [2, "d2"],
  ] as const) {
    const { battle: after, events } = run(start, summon(column, 2));
    const risen = after.squads.at(-1);
    assert.partialDeepStrictEqual(risen, {
      unit: "bones",
      side: "attacker",
      health: 6,
      origin: { by: "a1", of },
    });
    assert.deepEqual(risen?.hex, fromOffset(column, 2));
    // There is time to look at it: not before the next round
    assert.equal(risen?.acted, true);
    assert.equal(events[0]?.type, "squadSummoned");
  }
});

test("each of the fallen only once, and never who has been raised", () => {
  const start = battle([at("raiser", 0, 2), at("welder", 1, 2)], [at("foe", 4, 4)], { a2: { health: 0 } });
  const { state, battle: after } = run(start, summon(1, 2), end("d1"));
  const id = after.squads.at(-1)?.id;
  const squads = after.squads.map((squad) => (squad.id === id ? { ...squad, health: 0 } : squad));
  const again = { ...state, battle: { ...after, squads, active: "a1" } };
  assert.equal(refusal(again, summon(1, 2)), "noFallen");
});

test("not where somebody stands, something lies, or nobody has fallen", () => {
  const start = battle([at("raiser", 0, 2), at("welder", 1, 2)], [at("foe", 1, 2 + 2), at("foe", 2, 2)], {
    a2: { health: 0, hex: fromOffset(2, 2) },
  });
  assert.equal(refusal(start, summon(2, 2)), "occupied");
  assert.equal(refusal(start, summon(1, 2)), "noFallen");
  const targets = legalCommands(rules, start, "amber").filter(({ type }) => type === "useAbility");
  assert.deepEqual(targets, []);
});

test("somebody called stands beside the caller, one at a time", () => {
  const start = battle([at("caller", 0, 2)], [at("foe", 4, 4)]);
  const first = run(start, summon(1, 2));
  assert.partialDeepStrictEqual(first.battle.squads.at(-1), { unit: "imp", origin: { by: "a1", of: null } });
  const imp = first.battle.squads.at(-1)?.id ?? "";
  // d1, then the second round: a1, d1, imp. In the third the ability would be ready
  const later = run(first.state, end("d1"), end("a1"), end("d1"), end(imp));
  assert.equal(later.battle.active, "a1");
  assert.equal(refusal(later.state, summon(0, 3)), "alreadyCalled");
  const squads = later.battle.squads.map((squad) => (squad.id === imp ? { ...squad, health: 0 } : squad));
  const alone = { ...later.state, battle: { ...later.battle, squads } };
  const second = run(alone, summon(0, 3));
  const ids = second.battle.squads.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
});

test("whoever has been called goes with the caller, and the battle is over if nobody else is left", () => {
  const start = battle([at("caller", 1, 2), at("welder", 0, 4)], [at("foe", 2, 2)]);
  const strike = { type: "attack", squad: "d1", target: "a1" } as const;
  const called = run(start, summon(0, 2));
  const { battle: after, events } = run(called.state, end("a2"), strike);
  assert.equal(after.squads.at(-1)?.health, 0);
  assert.ok(events.some(({ type }) => type === "squadFaded"));
  assert.equal(after.winner, null);
  const alone = run(battle([at("caller", 1, 2)], [at("foe", 2, 2)]), summon(0, 2));
  assert.equal(run(alone.state, strike).battle.winner, "defender");
});

test("whoever has been raised stays without whoever did it", () => {
  const start = battle([at("raiser", 1, 2), at("welder", 0, 2)], [at("foe", 2, 2)], { a2: { health: 0 } });
  const { state } = run(start, summon(0, 2));
  const { battle: after } = run(state, { type: "attack", squad: "d1", target: "a1" });
  assert.equal(after.winner, null);
  assert.equal(after.squads.at(-1)?.health, 6);
});

test("the display makes the same out of the events", () => {
  const start = battle([at("caller", 1, 2), at("welder", 0, 4)], [at("foe", 2, 2)]);
  const called = run(start, summon(0, 2));
  assert.ok(start.battle);
  const shown = called.events.reduce(afterEvent, start.battle);
  assert.deepEqual(shown.squads.at(-1), called.battle.squads.at(-1));
  const { events } = run(called.state, end("a2"), { type: "attack", squad: "d1", target: "a1" });
  const last = events.reduce(afterEvent, called.battle);
  assert.equal(last.squads.at(-1)?.health, 0);
  assert.ok(last.board[hexKey(fromOffset(0, 2))]);
});

test("graves are where somebody can be raised, and only while there is somebody who could do it", () => {
  const placesOf = (own: Places, foes: Places, change: Readonly<Record<string, Partial<Squad>>>) => {
    const state = battle(own, foes, change).battle;
    assert.ok(state);
    return graves(rules, state);
  };
  const fallen = { a2: { health: 0 }, d2: { health: 0 } };
  const own = [at("raiser", 0, 2), at("welder", 1, 2)];
  const foes = [at("foe", 4, 2), at("welder", 2, 2)];
  assert.deepEqual(placesOf(own, foes, fallen), [fromOffset(1, 2), fromOffset(2, 2)]);
  assert.deepEqual(placesOf(own, foes, { ...fallen, a1: { health: 0 } }), []);
  // Somebody stands on one of them
  assert.deepEqual(placesOf(own, foes, { ...fallen, a1: { hex: fromOffset(1, 2) } }), [fromOffset(2, 2)]);
});
