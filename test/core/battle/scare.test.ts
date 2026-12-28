// Fear (GAME_DESIGN §6): an enemy runs away on its own feet, as far from what scares it as it gets, and does not strike back.
import assert from "node:assert/strict";
import { test } from "node:test";
import { apply } from "../../../src/core/apply.ts";
import type { Squad } from "../../../src/core/battle/state.ts";
import { type BattleEvent, battleEvents, type Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import type { GameState } from "../../../src/core/state.ts";
import type { UnitDef } from "../../../src/story/types.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, board, rules as mini } from "../../fixtures/battle.ts";

const plain = { health: 40, attack: 10, armour: 0, speed: 3, initiative: 9, range: 1 };
const units: UnitDef[] = [
  { ...plain, id: "howler", abilities: [{ use: "scare", range: 2, distance: 2, reload: 2 }] },
  { ...plain, id: "foe", initiative: 5 },
  { ...plain, id: "rock", initiative: 4, steady: true },
];
const rules = { ...mini, units: [...mini.units, ...units] };
const ground = { rules, board, attacker: "amber", defender: "violet" };
type Places = Parameters<typeof battleOf>[0];
const battle = (own: Places, foes: Places, change: Readonly<Record<string, Partial<Squad>>> = {}) =>
  battleOf(own, foes, change, ground);
const scare = (column: number, row: number): Command => ({
  ...{ type: "useAbility", squad: "a1", ability: 0, target: fromOffset(column, row) },
});
function run(start: GameState, command: Command) {
  const result = apply(rules, start, command);
  assert.ok(result.ok, result.ok ? "" : result.reason);
  const events: readonly BattleEvent[] = battleEvents(result.events);
  assert.ok(result.state.battle);
  return { events, battle: result.state.battle };
}
const refusal = (state: GameState, command: Command) => {
  const result = apply(rules, state, command);
  return result.ok ? null : result.reason;
};
const placeOf = ({ squads }: { squads: readonly Squad[] }, id: string) =>
  squads.find((squad) => squad.id === id)?.hex;

test("it runs as far away as it gets, around whatever is in the way", () => {
  const open = run(battle([at("howler", 0, 2)], [at("foe", 1, 2)]), scare(1, 2));
  assert.deepEqual(placeOf(open.battle, "d1"), fromOffset(3, 2));
  const [first] = open.events;
  assert.ok(first?.type === "squadScared" && first.path.length === 3 && first.target === "d1");
  // Somebody stands right behind it: a push would end there
  const start = battle([at("howler", 2, 4)], [at("foe", 2, 3 - 1), at("rock", 2, 0)]);
  assert.equal(refusal(start, scare(2, 2)), null);
  assert.notDeepEqual(placeOf(run(start, scare(2, 2)).battle, "d1"), fromOffset(2, 2));
});

test("whoever is scared does not strike back in this round", () => {
  const { battle: after } = run(battle([at("howler", 0, 2)], [at("foe", 1, 2)]), scare(1, 2));
  assert.equal(after.squads.find(({ id }) => id === "d1")?.countered, true);
});

test("neither own squads nor whoever is steady, and nobody who cannot get away", () => {
  const start = battle([at("howler", 1, 2), at("foe", 0, 2)], [at("rock", 2, 2)]);
  assert.equal(refusal(start, scare(0, 2)), "noTarget");
  assert.equal(refusal(start, scare(2, 2)), "steady");
  // The corner of the hangar: every other hex is nearer
  const corner = battle([at("howler", 2, 2)], [at("foe", 4, 2)]);
  const { battle: moved } = run(corner, scare(4, 2));
  assert.notDeepEqual(placeOf(moved, "d1"), fromOffset(3, 2));
});

test("a trap on its way catches it", () => {
  const start = battle([at("howler", 0, 2)], [at("foe", 1, 2)]);
  assert.ok(start.battle);
  const traps = { [hexKey(fromOffset(3, 2))]: { side: "attacker", harm: 7 } as const };
  const { battle: after, events } = run({ ...start, battle: { ...start.battle, traps } }, scare(1, 2));
  assert.equal(after.squads.find(({ id }) => id === "d1")?.health, 33);
  assert.ok(events.some(({ type }) => type === "trapSprung"));
});

test("the display sees it in the same place", () => {
  const start = battle([at("howler", 0, 2)], [at("foe", 1, 2)]);
  assert.ok(start.battle);
  const { battle: after, events } = run(start, scare(1, 2));
  assert.deepEqual(placeOf(events.reduce(afterEvent, start.battle), "d1"), placeOf(after, "d1"));
});
