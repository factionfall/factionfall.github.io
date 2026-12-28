// Whoever walks through fire (GAME_DESIGN §6): it does not burn, and every fire it gets to leads to all others.
import assert from "node:assert/strict";
import { test } from "node:test";
import { apply, legalCommands } from "../../../src/core/apply.ts";
import { harmAt } from "../../../src/core/battle/effects.ts";
import { reachOf } from "../../../src/core/battle/reach.ts";
import type { BattleState, Fires } from "../../../src/core/battle/state.ts";
import { type BattleEvent, battleEvents, type Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import type { GameState } from "../../../src/core/state.ts";
import type { UnitDef } from "../../../src/story/types.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, board, rules as mini } from "../../fixtures/battle.ts";

const plain = { health: 40, attack: 10, armour: 0, speed: 1, initiative: 9, range: 1 };
const units: UnitDef[] = [
  { ...plain, id: "ember", firewalks: true },
  { ...plain, id: "foe", initiative: 5 },
];
const rules = { ...mini, units: [...mini.units, ...units] };
const ground = { rules, board, attacker: "amber", defender: "violet" };
const burning = (...places: readonly (readonly [number, number])[]): Fires =>
  Object.fromEntries(places.map(([column, row]) => [hexKey(fromOffset(column, row)), { harm: 6, until: 9 }]));
type Places = Parameters<typeof battleOf>[0];
function field(own: Places, foes: Places, fires: Fires, more: Partial<BattleState> = {}): GameState {
  const start = battleOf(own, foes, {}, ground);
  assert.ok(start.battle);
  return { ...start, battle: { ...start.battle, fires, ...more } };
}
const move = (column: number, row: number): Command => ({
  ...{ type: "moveSquad", squad: "a1", to: fromOffset(column, row) },
});
function run(start: GameState, ...commands: readonly Command[]) {
  let [state, all]: [GameState, readonly BattleEvent[]] = [start, []];
  for (const command of commands) {
    const result = apply(rules, state, command);
    assert.ok(result.ok, result.ok ? "" : result.reason);
    [state, all] = [result.state, [...all, ...battleEvents(result.events)]];
  }
  assert.ok(state.battle);
  return { state, events: all, battle: state.battle };
}
const goals = (state: GameState) =>
  legalCommands(rules, state, "amber").flatMap((command) =>
    command.type === "moveSquad" ? [hexKey(command.to)] : [],
  );
const FAR = hexKey(fromOffset(4, 2));

test("from a fire it stands in to any other one, without walking", () => {
  const start = field([at("ember", 0, 2)], [at("foe", 4, 4)], burning([0, 2], [4, 2]));
  assert.ok(goals(start).includes(FAR));
  const { battle, events } = run(start, move(4, 2));
  assert.deepEqual(battle.squads[0]?.hex, fromOffset(4, 2));
  assert.deepEqual(
    events.map(({ type }) => type),
    ["squadPassed"],
  );
  assert.ok(start.battle);
  assert.deepEqual(events.reduce(afterEvent, start.battle).squads[0]?.hex, fromOffset(4, 2));
});

test("a fire on its way is a door as well", () => {
  const start = field([at("ember", 0, 2)], [at("foe", 4, 4)], burning([1, 2], [4, 2]));
  const { battle, events } = run(start, move(4, 2));
  assert.deepEqual(battle.squads[0]?.hex, fromOffset(4, 2));
  assert.deepEqual(
    events.map(({ type }) => type),
    ["squadMoved", "squadPassed"],
  );
});

test("not without a fire to enter, not where somebody stands, and nobody else", () => {
  assert.ok(!goals(field([at("ember", 0, 2)], [at("foe", 4, 4)], burning([4, 2]))).includes(FAR));
  assert.ok(!goals(field([at("ember", 0, 2)], [at("foe", 4, 2)], burning([0, 2], [4, 2]))).includes(FAR));
  assert.ok(!goals(field([at("welder", 0, 2)], [at("foe", 4, 4)], burning([0, 2], [4, 2]))).includes(FAR));
  const barriers = { [FAR]: { side: "defender", until: 9 } as const };
  const barred = field([at("ember", 0, 2)], [at("foe", 4, 4)], burning([0, 2], [4, 2]), { barriers });
  assert.ok(!goals(barred).includes(FAR));
});

test("fire does not hurt it, everybody else as before", () => {
  const fires = burning([0, 2], [4, 4]);
  const start = field([at("ember", 0, 2)], [at("foe", 4, 4)], fires);
  const { battle } = run(start, { type: "endTurn", squad: "a1" }, { type: "endTurn", squad: "d1" });
  assert.deepEqual(
    battle.squads.map(({ health }) => health),
    [40, 34],
  );
  assert.equal(harmAt(rules, battle, fromOffset(0, 2), "ember"), 0);
  assert.equal(harmAt(rules, battle, fromOffset(0, 2)), 6);
});

test("a trap waits behind the door too, and its reach shows where it could strike", () => {
  const traps = { [FAR]: { side: "defender", harm: 7 } as const };
  const start = field([at("ember", 0, 2)], [at("foe", 4, 4)], burning([0, 2], [4, 2]), { traps });
  assert.equal(run(start, move(4, 2)).battle.squads[0]?.health, 33);
  const [ember] = start.battle?.squads ?? [];
  assert.ok(start.battle && ember);
  const strikes = reachOf(rules, start.battle, ember).strikes.map(hexKey);
  assert.ok(strikes.includes(hexKey(fromOffset(3, 2))));
});
