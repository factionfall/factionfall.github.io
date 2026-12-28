// Walls that somebody raises (GAME_DESIGN §6): ordinary obstacles in an arc, for both sides, and gone after some rounds.
import assert from "node:assert/strict";
import { test } from "node:test";
import { apply, legalCommands } from "../../../src/core/apply.ts";
import type { Squad } from "../../../src/core/battle/state.ts";
import { type BattleEvent, battleEvents, type Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import type { GameState } from "../../../src/core/state.ts";
import type { UnitDef } from "../../../src/story/types.ts";
import { at, battleOf, board, rules as mini } from "../../fixtures/battle.ts";

const plain = { health: 40, attack: 10, armour: 0, speed: 3, initiative: 9, range: 1 };
const units: UnitDef[] = [
  {
    ...{ ...plain, id: "mason" },
    abilities: [{ use: "raise", obstacle: "stones", range: 2, spread: 1, rounds: 1, reload: 2 }],
  },
  {
    ...{ ...plain, id: "bomber" },
    abilities: [
      { use: "blast", range: 4, radius: 1, attack: 10 },
      { use: "push", range: 2, distance: 3 },
    ],
  },
  { ...plain, id: "foe", initiative: 5 },
];
const obstacles = [...(mini.obstacles ?? []), { id: "stones", breaks: true } as const];
const rules = { ...mini, units: [...mini.units, ...units], obstacles };
const ground = { rules, board, attacker: "amber", defender: "violet" };
type Places = Parameters<typeof battleOf>[0];
const battle = (own: Places, foes: Places, change: Readonly<Record<string, Partial<Squad>>> = {}) =>
  battleOf(own, foes, change, ground);
const key = (column: number, row: number) => hexKey(fromOffset(column, row));
const wall = (column: number, row: number, squad = "a1"): Command => ({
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
  return { state, events, battle: state.battle, stones: Object.keys(state.battle.obstacles).sort() };
}
function refusal(state: GameState, command: Command) {
  const result = apply(rules, state, command);
  return result.ok ? null : result.reason;
}

test("an arc of obstacles that nobody passes, friend or foe, until its time is up", () => {
  const start = battle([at("mason", 0, 2)], [at("foe", 4, 2)]);
  const { state, events, battle: raised, stones } = run(start, wall(2, 2));
  // Not on the walls of the hangar above and below, nobody could stand there
  assert.deepEqual(stones, [key(2, 2)]);
  assert.partialDeepStrictEqual(events[0], { type: "wallRaised", squad: "a1", obstacle: "stones", until: 2 });
  assert.deepEqual(raised.crumbles, { [key(2, 2)]: { obstacle: "stones", until: 2 } });
  const goals = legalCommands(rules, state, "violet").flatMap((command) =>
    command.type === "moveSquad" ? [hexKey(command.to)] : [],
  );
  assert.ok(goals.length > 0 && !goals.includes(key(2, 2)));
  const second = run(state, end("d1"));
  assert.deepEqual(second.stones, [key(2, 2)]);
  const third = run(second.state, end("a1"), end("d1"));
  assert.deepEqual(third.stones, []);
  assert.deepEqual(third.battle.crumbles, {});
  assert.partialDeepStrictEqual(third.events, [
    { type: "squadDefended" },
    { type: "roundStarted", round: 3 },
    { type: "wallCrumbled", obstacle: "stones" },
  ]);
});

test("only on free ground: around squads, and not where something stands or lies", () => {
  const open = battle([at("mason", 2, 2)], [at("foe", 3, 2), at("foe", 4, 4)]);
  assert.equal(refusal(open, wall(3, 2)), "occupied");
  assert.equal(refusal(open, wall(2, 2)), "occupied");
  assert.equal(refusal(open, wall(1, 1)), "noEffect");
  // (3, 2) lies between: whoever stands there stays free
  assert.deepEqual(run(open, wall(4, 2)).stones, [key(4, 2)]);
  assert.ok(open.battle);
  const trapped = {
    ...open,
    battle: { ...open.battle, traps: { [key(4, 2)]: { side: "defender", harm: 3 } as const } },
  };
  assert.equal(refusal(trapped, wall(4, 2)), "noEffect");
});

test("a blast sweeps it away, and then nothing is left to crumble", () => {
  const start = battle([at("mason", 0, 2), at("bomber", 0, 1)], [at("foe", 3, 2)]);
  const swept = run(start, wall(2, 2), {
    ...{ type: "useAbility", squad: "a2", ability: 0, target: fromOffset(3, 2) },
  });
  assert.deepEqual(swept.stones, []);
  const later = run(swept.state, end("d1"), end("a1"), end("a2"), end("d1"));
  assert.ok(!later.events.some(({ type }) => type === "wallCrumbled"));
  assert.deepEqual(later.battle.crumbles, {});
});

test("a shove ends at it", () => {
  const start = battle([at("mason", 0, 1), at("bomber", 0, 2)], [at("foe", 1, 2)]);
  const push = { type: "useAbility", squad: "a2", ability: 1, target: fromOffset(1, 2) } as const;
  assert.equal(refusal(run(start, end("a1")).state, push), null);
  assert.equal(refusal(run(start, wall(2, 2)).state, push), "noEffect");
});

test("whoever asks for the targets gets exactly the hexes that the rule allows", () => {
  const start = battle([at("mason", 0, 1), at("mason", 0, 2)], [at("foe", 1, 2)]);
  const { state } = run(start, wall(2, 2));
  const asked = (one: GameState) =>
    legalCommands(rules, one, "amber")
      .flatMap((command) => (command.type === "useAbility" ? [hexKey(command.target)] : []))
      .sort();
  for (const one of [start, state]) {
    const { active = "", board: fields = {} } = one.battle ?? {};
    const allowed = Object.values(fields).filter(
      ({ hex }) => refusal(one, { type: "useAbility", squad: active, ability: 0, target: hex }) === null,
    );
    assert.ok(allowed.length > 0);
    assert.deepEqual(asked(one), allowed.map(({ hex }) => hexKey(hex)).sort());
  }
});
