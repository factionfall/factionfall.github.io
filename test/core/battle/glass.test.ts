// Hourglasses and smoke (GAME_DESIGN §6), on the deck of `mini`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseBattleCommand } from "../../../src/ai/battle/choose.ts";
import { SKILLS } from "../../../src/ai/battle/skill.ts";
import { legalBattleCommands } from "../../../src/core/battle/apply.ts";
import { sightAt } from "../../../src/core/battle/mist.ts";
import { turnQueue } from "../../../src/core/battle/order.ts";
import type { BattleState } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import { seedRng } from "../../../src/core/rng.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, refusal, rules } from "../../fixtures/battle.ts";

const deck: Ground = {
  rules,
  board: readMap({
    id: "deck",
    legend: { d: "deck" },
    rows: Array.from({ length: 5 }, () => Array(9).fill("d0").join(" ")),
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row: number) => hexKey(fromOffset(column, row));
const place = fromOffset(3, 2);
const hit: Command = { type: "hitObstacle", squad: "a1", target: place };

function start(
  obstacles: BattleState["obstacles"],
  own: readonly Parameters<typeof at>[] = [["welder", 2, 2]],
  foes: readonly Parameters<typeof at>[] = [["welder", 8, 4]],
): GameState {
  const state = battleOf(
    own.map((one) => at(...one)),
    foes.map((one) => at(...one)),
    {},
    deck,
  );
  assert.ok(state.battle);
  return { ...state, battle: { ...state.battle, obstacles } };
}
const inOrder = (battle: BattleState) => {
  const { current, next } = turnQueue(rules, battle);
  return [current.map(({ id }) => id), next.map(({ id }) => id)];
};

test("a turned glass reverses the order at once, and turning it again brings the old one back", () => {
  const [quick, middle, slow] = ["slinger", "winch", "welder"];
  const before = start(
    { [key(3, 2)]: "egg-timer" },
    [[quick, 2, 2]],
    [
      [middle, 8, 1],
      [slow, 8, 4],
    ],
  );
  assert.ok(before.battle);
  assert.deepEqual(inOrder(before.battle), [
    ["a1", "d1", "d2"],
    ["a1", "d1", "d2"],
  ]);
  const { battle, events } = play(before, hit);
  assert.deepEqual(events[0], {
    ...{ type: "glassTurned", squad: "a1", obstacle: "egg-timer", hex: place },
    ...{ leaves: "egg-timer-turned", backwards: true },
  });
  assert.deepEqual(inOrder(battle), [
    ["d2", "d1"],
    ["d2", "d1", "a1"],
  ]);
  assert.equal(events.reduce(afterEvent, before.battle).obstacles[key(3, 2)], "egg-timer-turned");
  // The one that is there already counts as well
  const two = start(
    { [key(3, 2)]: "egg-timer", [key(6, 0)]: "egg-timer-turned" },
    [[quick, 2, 2]],
    [
      [middle, 8, 1],
      [slow, 8, 4],
    ],
  );
  assert.ok(two.battle);
  const back = play({ ...two, battle: { ...two.battle, active: "a1" } }, hit);
  assert.equal(back.events[0]?.type === "glassTurned" && back.events[0].backwards, false);
  assert.deepEqual(inOrder(back.battle), [
    ["d1", "d2"],
    ["a1", "d1", "d2"],
  ]);
});

test("a glass can only be turned from beside it, and the AI is offered it", () => {
  const near = start({ [key(3, 2)]: "egg-timer" });
  const far = start({ [key(5, 2)]: "egg-timer" });
  assert.ok(near.battle && far.battle);
  const turns = (battle: BattleState) =>
    legalBattleCommands(rules, battle).filter(({ type }) => type === "hitObstacle");
  assert.equal(turns(near.battle).length, 1);
  assert.equal(turns(far.battle).length, 0);
  assert.equal(refusal(far, { ...hit, target: fromOffset(5, 2) }), "outOfRange");
});

test("smoke lies around a pot until the end of the next round, and hurts nobody", () => {
  // Rolls two hexes, up to whoever stands there
  const state = start({ [key(3, 2)]: "smoker" }, [["welder", 2, 2]], [["slinger", 6, 2]]);
  assert.ok(state.battle);
  const { battle, events } = play({ ...state, battle: { ...state.battle, active: "a1" } }, hit);
  assert.deepEqual(
    events.slice(0, 3).map(({ type }) => type),
    ["obstacleRolled", "obstacleBurst", "steamRose"],
  );
  const target = battle.squads.find(({ id }) => id === "d1") ?? assert.fail();
  assert.equal(target.health, state.battle.squads.find(({ id }) => id === "d1")?.health);
  assert.equal(sightAt(battle, target.hex, state.battle.round + 1), 1);
  assert.equal(sightAt(battle, target.hex, state.battle.round + 2), Number.POSITIVE_INFINITY);
  assert.equal(sightAt(battle, fromOffset(2, 2)), Number.POSITIVE_INFINITY);
  assert.deepEqual(events.reduce(afterEvent, state.battle).shades, battle.shades);
});

test("the AI plays on with both on the board", () => {
  let state = start(
    { [key(3, 2)]: "egg-timer", [key(4, 3)]: "smoker" },
    [["welder", 2, 2]],
    [["slinger", 6, 2]],
  );
  for (let turn = 0; turn < 30 && state.battle && !state.battle.winner; turn++)
    state = play(
      state,
      chooseBattleCommand(rules, state.battle, SKILLS.normal, seedRng(turn, "glass")),
    ).state;
  assert.ok(state.battle?.winner);
});
