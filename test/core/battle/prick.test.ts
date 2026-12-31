// Dolls and totems (GAME_DESIGN §6), on the deck of `mini`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseBattleCommand } from "../../../src/ai/battle/choose.ts";
import { SKILLS } from "../../../src/ai/battle/skill.ts";
import { legalBattleCommands } from "../../../src/core/battle/apply.ts";
import { mightOf } from "../../../src/core/battle/might.ts";
import type { BattleState } from "../../../src/core/battle/state.ts";
import type { BattleEvent, Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import { seedRng } from "../../../src/core/rng.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { beatsOf } from "../../../src/view/beats.ts";
import { at, battleOf, type Ground, play, raised, refusal, rules } from "../../fixtures/battle.ts";

const deck: Ground = {
  rules,
  board: readMap({
    id: "deck",
    legend: { d: "deck" },
    rows: Array.from({ length: 5 }, () => Array(10).fill("d0").join(" ")),
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row: number) => hexKey(fromOffset(column, row));
const touch = (column: number, row: number): Command => ({
  ...{ type: "hitObstacle", squad: "a1" },
  target: fromOffset(column, row),
});

type Placed = Parameters<typeof at>;
function start(
  obstacles: BattleState["obstacles"],
  own: readonly Placed[],
  foes: readonly Placed[],
): GameState {
  const state = battleOf(
    own.map((one) => at(...one)),
    foes.map((one) => at(...one)),
    {},
    deck,
  );
  assert.ok(state.battle);
  return { ...state, battle: { ...state.battle, obstacles, active: "a1" } };
}
const squad = (battle: BattleState, id: string) =>
  battle.squads.find((one) => one.id === id) ?? assert.fail(id);
const types = (events: readonly BattleEvent[]) => events.map(({ type }) => type);

const facing = (obstacle: string, foes: readonly Placed[], own: readonly Placed[] = []) =>
  start({ [key(3, 2)]: obstacle }, [["welder", 2, 2], ...own], foes);

test("whoever is nearest to the doll feels it, however far away, and not whoever pricks", () => {
  const state = facing("dummy", [
    ["welder", 9, 2],
    ["slinger", 7, 2],
  ]);
  const { state: after, events } = play(state, touch(3, 2));
  assert.deepEqual(types(events).slice(0, 2), ["dollPricked", "squadHarmed"]);
  const { battle } = after;
  assert.ok(battle && state.battle);
  assert.equal(squad(battle, "d2").health, squad(state.battle, "d2").health - 6, "past the armour");
  assert.equal(squad(battle, "d1").health, squad(state.battle, "d1").health);
  assert.equal(battle.obstacles[key(3, 2)], "dummy-worn");
});

test("a friend who is nearer feels it, and of two who are equally near the enemy", () => {
  const felt = (foe: number) => {
    const { events } = play(facing("dummy", [["welder", foe, 2]], [["slinger", 5, 2]]), touch(3, 2));
    return events.flatMap((event) => (event.type === "dollPricked" ? [event.target] : []))[0];
  };
  assert.equal(felt(6), "a2");
  assert.equal(felt(1), "d1");
});

test("a worn doll falls apart, and whoever is too weak is routed", () => {
  const state = facing("dummy-worn", [
    ["slinger", 7, 2],
    ["welder", 9, 2],
  ]);
  assert.ok(state.battle);
  const weak = state.battle.squads.map((one) => (one.id === "d1" ? { ...one, health: 5 } : one));
  const { state: after, events } = play({ ...state, battle: { ...state.battle, squads: weak } }, touch(3, 2));
  assert.ok(types(events).includes("squadRouted"));
  assert.equal(after.battle?.obstacles[key(3, 2)], undefined);
});

test("neither works from afar", () => {
  for (const one of ["dummy", "relay"])
    assert.equal(refusal(facing(one, [["welder", 9, 2]]), touch(5, 2)), "noTarget");
  const far = start({ [key(5, 2)]: "dummy" }, [["slinger", 2, 2]], [["welder", 9, 2]]);
  assert.equal(refusal(far, touch(5, 2)), "outOfRange");
});

test("a totem serves whoever has touched it last, and only those near it", () => {
  const state = facing("relay", [["welder", 4, 2]], [["slinger", 9, 4]]);
  const { state: after } = play(state, touch(3, 2));
  const { battle } = after;
  assert.ok(state.battle && battle);
  const might = (now: BattleState, id: string) => mightOf(rules, now, squad(now, id));
  assert.equal(might(state.battle, "a1"), 0);
  assert.deepEqual(
    ["a1", "a2", "d1"].map((id) => might(battle, id)),
    [50, 0, 0],
  );
  const theirs = { ...battle, active: "d1" };
  const taken = play({ ...after, battle: theirs }, { ...touch(3, 2), squad: "d1" } as Command);
  assert.ok(taken.state.battle);
  assert.deepEqual(
    ["a1", "d1"].map((id) => might(taken.state.battle as BattleState, id)),
    [0, 50],
  );
});

test("nobody wins a totem that is theirs already", () => {
  assert.equal(refusal(facing("relay-left", [["welder", 9, 2]]), touch(3, 2)), "noEffect");
});

test("the display knows from the events alone what stands there afterwards", () => {
  for (const one of ["dummy", "dummy-worn", "relay"]) {
    const state = facing(one, [["slinger", 7, 2]]);
    const { state: after, events } = play(state, touch(3, 2));
    assert.ok(state.battle);
    const shown = events.reduce((battle, event) => afterEvent(battle, event), state.battle);
    assert.deepEqual(shown.obstacles, after.battle?.obstacles);
    assert.deepEqual(
      shown.squads.map(({ health }) => health),
      after.battle?.squads.map(({ health }) => health),
    );
  }
});

test("the AI pricks a doll that finishes somebody off, and never one that would hit its own", () => {
  const pricks = (begun: GameState) => {
    let state = begun;
    for (let steps = 0; steps < 4 && state.battle?.active === "a1" && !state.battle.winner; steps++) {
      const after = play(state, chooseBattleCommand(rules, state.battle, SKILLS.hard, seedRng(1, "doll")));
      if (after.events.some(({ type }) => type === "dollPricked")) return true;
      state = after.state;
    }
    return false;
  };
  const state = facing("dummy", [["slinger", 9, 2]]);
  assert.ok(state.battle);
  const weak = state.battle.squads.map((one) => (one.id === "d1" ? { ...one, health: 6 } : one));
  assert.ok(pricks({ ...state, battle: { ...state.battle, squads: weak } }));
  const own = facing("dummy", [["welder", 9, 2]], [["slinger", 5, 2]]);
  assert.ok(!pricks(own));
});
