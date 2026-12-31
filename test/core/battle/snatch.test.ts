// Thieves and highwaymen (GAME_DESIGN §6): the one robs, strikes and is off before the answer, the other goes for whoever is alone.
import assert from "node:assert/strict";
import { test } from "node:test";
import { apply } from "../../../src/core/apply.ts";
import { damageOf } from "../../../src/core/battle/attack.ts";
import type { Squad } from "../../../src/core/battle/state.ts";
import { type BattleEvent, battleEvents } from "../../../src/core/commands.ts";
import { distance, fromOffset } from "../../../src/core/hex.ts";
import type { GameState } from "../../../src/core/state.ts";
import type { UnitDef } from "../../../src/story/types.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, board, rules as mini } from "../../fixtures/battle.ts";

const plain = { health: 40, attack: 10, armour: 0, speed: 3, initiative: 9, range: 1 };
const units: UnitDef[] = [
  { ...plain, id: "thief", snatches: 2 },
  { ...plain, id: "bandit", preys: 50 },
  { ...plain, id: "foe", initiative: 5 },
];
const rules = { ...mini, units: [...mini.units, ...units] };
const ground = { rules, board, attacker: "amber", defender: "violet" };
type Places = Parameters<typeof battleOf>[0];
const battle = (own: Places, foes: Places, change: Readonly<Record<string, Partial<Squad>>> = {}) =>
  battleOf(own, foes, change, ground);
function attack(start: GameState, target = "d1") {
  const result = apply(rules, start, { type: "attack", squad: "a1", target });
  assert.ok(result.ok, result.ok ? "" : result.reason);
  assert.ok(result.state.battle);
  const events: readonly BattleEvent[] = battleEvents(result.events);
  return { events, types: events.map(({ type }) => type), battle: result.state.battle };
}
const find = ({ squads }: { squads: readonly Squad[] }, id: string) =>
  squads.find((squad) => squad.id === id) ?? assert.fail();

test("a thief strikes and is gone before the answer", () => {
  const { battle: after, types } = attack(battle([at("thief", 1, 2)], [at("foe", 2, 2)]));
  assert.equal(distance(find(after, "a1").hex, find(after, "d1").hex), 3);
  assert.equal(find(after, "a1").health, 40);
  assert.ok(find(after, "d1").health < 40);
  assert.deepEqual(types.slice(0, 2), ["squadHit", "squadSlipped"]);
});

test("it takes shield, ward and rousing first, so none of them helps against the blow", () => {
  const guarded = { d1: { shield: 6, ward: 2, boost: 50 } };
  const start = battle([at("thief", 1, 2)], [at("foe", 2, 2)], guarded);
  const { battle: after, events } = attack(start);
  const [first] = events;
  assert.deepEqual(first, { type: "squadRobbed", squad: "a1", target: "d1", shield: 6, ward: 2, boost: 50 });
  const [thief, foe] = [find(after, "a1"), find(after, "d1")];
  assert.deepEqual([thief.shield, thief.ward], [6, 2]);
  assert.deepEqual([foe.shield, foe.ward, foe.boost], [0, 0, 0]);
  // The rousing went into its own blow
  assert.equal(thief.boost, 0);
  assert.ok(foe.health <= 40 - 13, `${foe.health}`);
  assert.ok(start.battle);
  const shown = afterEvent(start.battle, first ?? assert.fail());
  assert.deepEqual([find(shown, "a1").shield, find(shown, "d1").shield], [6, 0]);
});

test("whoever has cut off its way strikes back", () => {
  // In the corner, with somebody on every free hex around it
  const start = battle([at("thief", 0, 0)], [at("foe", 1, 0), at("foe", 0, 1)]);
  const { battle: after, types } = attack(start);
  assert.deepEqual(find(after, "a1").hex, fromOffset(0, 0));
  assert.ok(!types.includes("squadSlipped"));
  assert.ok(find(after, "a1").health < 40);
});

test("a highwayman hits harder whoever stands alone, and nobody who has a friend beside them", () => {
  const alone = battle([at("bandit", 1, 2)], [at("foe", 2, 2), at("foe", 4, 0)]).battle ?? assert.fail();
  const together = battle([at("bandit", 1, 2)], [at("foe", 2, 2), at("foe", 3, 2)]).battle ?? assert.fail();
  const harm = (state: typeof alone) => damageOf(rules, state, find(state, "a1"), find(state, "d1"));
  assert.equal(harm(alone), 15);
  assert.equal(harm(together), 10);
  // Whoever has fallen is no company
  const left = {
    ...together,
    squads: together.squads.map((one) => (one.id === "d2" ? { ...one, health: 0 } : one)),
  };
  assert.equal(harm(left), 15);
});
