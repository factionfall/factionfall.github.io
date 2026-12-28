// A side whose faction has morale strikes twice once it is full (GAME_DESIGN §6). Of `mini`: amber has it here, violet has not.
import assert from "node:assert/strict";
import { test } from "node:test";
import { applyBattle } from "../../../src/core/battle/apply.ts";
import { foresee } from "../../../src/core/battle/foresee.ts";
import { isInspired, moraleOf } from "../../../src/core/battle/morale.ts";
import type { BattleCommand } from "../../../src/core/commands.ts";
import type { GameState } from "../../../src/core/state.ts";
import type { StoryPack } from "../../../src/story/types.ts";
import { at, battleOf } from "../../fixtures/battle.ts";
import mini from "../../fixtures/stories/mini/story.ts";

const brave: StoryPack = {
  ...mini,
  factions: mini.factions.map((one) => (one.id === "amber" ? { ...one, morale: { full: 4, rout: 2 } } : one)),
};
type Changes = Parameters<typeof battleOf>[2];

/** A welder (attack 9, armour 3) beside another one, and a slinger behind the enemy who acts after them. */
function field(points: number, change: Changes = {}): GameState {
  const state = battleOf([at("welder", 0, 2)], [at("welder", 1, 2), at("slinger", 4, 4)], {
    d2: { acted: true },
    ...change,
  });
  assert.ok(state.battle);
  return { ...state, battle: { ...state.battle, active: "a1", morale: { attacker: points, defender: 0 } } };
}
const attack: BattleCommand = { type: "attack", squad: "a1", target: "d1" };
function strikes({ battle }: GameState) {
  assert.ok(battle);
  const result = applyBattle(brave, battle, attack);
  assert.ok(result.ok);
  const hits = result.events.flatMap((event) => (event.type === "squadHit" ? [event] : []));
  return { ...result, hits };
}

test("every hit that takes health brings a point, every rout more", () => {
  const { battle, hits } = strikes(field(0));
  assert.equal(hits.length, 2);
  assert.deepEqual(battle.morale, { attacker: 1, defender: 0 });
  assert.equal(strikes(field(0, { d1: { health: 1 } })).battle.morale.attacker, 3);
  // Everything went into the shield
  assert.equal(strikes(field(0, { d1: { shield: 50 } })).battle.morale.attacker, 0);
});

test("it is told when it is full, and does not go beyond that", () => {
  const { battle, events } = strikes(field(3));
  assert.ok(events.some((event) => event.type === "moraleFull" && event.side === "attacker"));
  assert.equal(battle.morale.attacker, 4);
  assert.ok(isInspired(brave, battle, "attacker") && !isInspired(brave, battle, "defender"));
  assert.deepEqual(moraleOf(brave, battle, "attacker"), { points: 4, full: 4 });
  assert.equal(moraleOf(brave, battle, "defender"), null);
});

test("the next attack strikes twice before the answer, and the second blow is the first point again", () => {
  const { battle, hits } = strikes(field(4));
  assert.deepEqual(
    hits.map(({ squad, again = false, counter }) => [squad, again, counter]),
    [
      ["a1", false, false],
      ["a1", true, false],
      ["d1", false, true],
    ],
  );
  assert.equal(battle.squads.find(({ id }) => id === "d1")?.health, 20 - 2 * 6);
  assert.equal(battle.morale.attacker, 1);
});

test("if the first blow is enough, the courage stays", () => {
  const { battle, hits } = strikes(field(4, { d1: { health: 5 } }));
  assert.equal(hits.length, 1);
  assert.equal(battle.morale.attacker, 4);
});

test("nobody else has any", () => {
  const { battle } = field(4);
  assert.ok(battle);
  const result = applyBattle(mini, battle, attack);
  assert.ok(result.ok);
  assert.equal(result.events.filter(({ type }) => type === "squadHit").length, 2);
});

test("both blows are foreseen", () => {
  const foreseen = foresee(brave, field(4), attack);
  assert.ok(foreseen.ok);
  const blows = foreseen.events.flatMap(({ event }) =>
    event.type === "squadHit" ? [event.again ?? false] : [],
  );
  assert.deepEqual(blows, [false, true, false]);
});
