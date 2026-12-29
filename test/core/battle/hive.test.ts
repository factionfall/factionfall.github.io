// Beehives (GAME_DESIGN §6). The nest of `mini` costs 2 health each turn.
import assert from "node:assert/strict";
import { test } from "node:test";
import { type BattleState, findSquad, type Squad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, rules } from "../../fixtures/battle.ts";

const garden: Ground = {
  rules,
  board: readMap({
    id: "garden",
    legend: { d: "deck", c: "coolant" },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 c0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
    ],
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row: number) => hexKey(fromOffset(column, row));
const hit: Command = { type: "hitObstacle", squad: "a1", target: fromOffset(3, 2) };

function scene(
  own: readonly ReturnType<typeof at>[],
  foes: readonly ReturnType<typeof at>[],
  change: Readonly<Record<string, Partial<Squad>>> = {},
): GameState {
  const start = battleOf(own, foes, change, garden);
  assert.ok(start.battle);
  return { ...start, battle: { ...start.battle, obstacles: { [key(3, 2)]: "nest" } } };
}

/** What the display makes of the events has to be what has happened. */
function checked(state: GameState, command: Command) {
  assert.ok(state.battle);
  const result = play(state, command);
  const shown = result.events.reduce(afterEvent, state.battle);
  const of = ({ squads }: BattleState) =>
    squads.map((one) => [hexKey(one.hex), one.health, one.shield, one.swarm]);
  assert.deepEqual(of(shown), of(result.battle));
  assert.deepEqual(shown.obstacles, result.battle.obstacles);
  return { ...result, swarmOf: (id: string) => findSquad(result.battle, id)?.swarm };
}
const types = (events: readonly { readonly type: string }[]) => events.map(({ type }) => type);

test("from beside it the bees go for whoever is nearest, and of two for an enemy", () => {
  const { battle, swarmOf } = checked(
    scene([at("slinger", 2, 2)], [at("welder", 4, 2), at("welder", 7, 2)]),
    hit,
  );
  assert.deepEqual(battle.obstacles, {});
  assert.deepEqual([swarmOf("a1"), swarmOf("d1"), swarmOf("d2")], [0, 2, 0]);
});

test("they go for one's own people if those are nearer", () => {
  const { swarmOf } = checked(scene([at("slinger", 2, 2)], [at("welder", 6, 2)]), hit);
  assert.deepEqual([swarmOf("a1"), swarmOf("d1")], [2, 0]);
});

test("a shot breaks it as well", () => {
  const { swarmOf } = checked(scene([at("slinger", 0, 2)], [at("welder", 4, 2)]), hit);
  assert.equal(swarmOf("d1"), 2);
});

test("they sting at the start of each turn, a shield first, and armour does not help", () => {
  const state = scene([at("slinger", 2, 2)], [at("welder", 4, 2)], { d1: { shield: 1 } });
  const { battle, events } = checked(state, hit);
  assert.ok(types(events).includes("swarmStung"));
  const target = findSquad(battle, "d1");
  assert.deepEqual([target?.shield, target?.health, target?.swarm], [0, 19, 2]);
});

test("a way through water drives them off, and so does fire below one's feet", () => {
  const chased = scene([at("slinger", 2, 2)], [at("welder", 8, 4)], { a1: { swarm: 2 } });
  const wet = checked(chased, { type: "moveSquad", squad: "a1", to: fromOffset(1, 2) });
  assert.deepEqual([wet.swarmOf("a1"), types(wet.events)], [0, ["squadMoved", "swarmLeft"]]);
  assert.ok(chased.battle);
  const fires = { [key(2, 2)]: { harm: 1, until: 9 } };
  const burnt = checked({ ...chased, battle: { ...chased.battle, fires } }, { type: "endTurn", squad: "a1" });
  assert.equal(burnt.swarmOf("a1"), 0);
});

test("whoever is shoved against it breaks it, and is nearest", () => {
  // The winch pushes the welder against it
  const state = scene([at("winch", 0, 2)], [at("welder", 2, 2)]);
  const push: Command = { type: "useAbility", squad: "a1", ability: 1, target: fromOffset(2, 2) };
  const { battle, swarmOf } = checked(state, push);
  assert.deepEqual(battle.obstacles, {});
  assert.equal(swarmOf("d1"), 2);
});

test("when the one they are after falls they go for whoever is nearest then", () => {
  const state = scene([at("slinger", 2, 2)], [at("welder", 4, 2), at("welder", 6, 2)], {
    d1: { swarm: 2, health: 1 },
  });
  const { battle, swarmOf } = checked(state, { type: "endTurn", squad: "a1" });
  assert.equal(findSquad(battle, "d1")?.health, 0);
  // Both are two hexes away: an enemy of whoever acts, and that was the one who fell
  assert.deepEqual([swarmOf("a1"), swarmOf("d1"), swarmOf("d2")], [2, 0, 0]);
});
