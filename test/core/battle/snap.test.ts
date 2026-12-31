// Plants that bite (GAME_DESIGN §6). The vise of `mini` takes 4 from whoever stops beside it, and is ready again after two rounds have ended.
import assert from "node:assert/strict";
import { test } from "node:test";
import { biteHarm, plantsIn, snapsAt } from "../../../src/core/battle/snap.ts";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { BattleEvent, Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, rules } from "../../fixtures/battle.ts";

const deck: Ground = {
  rules,
  board: readMap({
    id: "deck",
    legend: { d: "deck" },
    rows: Array.from({ length: 5 }, () => Array(12).fill("d0").join(" ")),
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row = 2) => hexKey(fromOffset(column, row));
const go = (column: number, row = 2): Command => ({
  ...{ type: "moveSquad", squad: "a1", to: fromOffset(column, row) },
});
type Placed = Parameters<typeof at>;

function around(
  thing: string,
  own: readonly Placed[],
  foes: readonly Placed[],
  change: Parameters<typeof battleOf>[2] = {},
): GameState & { readonly battle: BattleState } {
  const state = battleOf(
    own.map((one) => at(...one)),
    foes.map((one) => at(...one)),
    change,
    deck,
  );
  assert.ok(state.battle);
  return { ...state, battle: { ...state.battle, obstacles: { [key(5)]: thing }, active: "a1" } };
}
const bitten = (events: readonly BattleEvent[]) =>
  events.flatMap((event) => (event.type === "plantSnapped" ? [event.squad] : []));

test("it bites whoever stops beside it, and then it chews", () => {
  const start = around("vise", [["welder", 3, 2]], [["welder", 10, 2]]);
  const { battle, events } = play(start, go(4));
  assert.deepEqual(bitten(events), ["a1"]);
  assert.equal(findSquad(battle, "a1")?.health, 20 - 4);
  assert.equal(battle.obstacles[key(5)], "vise-shut");
  assert.equal(battle.active, "a1", "their turn goes on");
  assert.deepEqual(events.reduce(afterEvent, start.battle).obstacles, battle.obstacles);
});

test("whoever only passes by is safe, and so is everybody while it chews", () => {
  const past = around("vise", [["welder", 4, 3]], [["welder", 10, 2]]);
  const { events } = play(past, go(3, 3));
  assert.deepEqual(bitten(events), []);
  const chews = around("vise-shut", [["welder", 3, 2]], [["welder", 10, 2]]);
  assert.deepEqual(bitten(play(chews, go(4)).events), []);
});

test("whoever dies of it is gone, and the turn goes to the next one", () => {
  const start = around(
    "vise",
    [
      ["welder", 3, 2],
      ["welder", 0, 0],
    ],
    [["welder", 10, 2]],
    { a1: { health: 3 } },
  );
  const { battle } = play(start, go(4));
  assert.equal(findSquad(battle, "a1")?.health, 0);
  assert.notEqual(battle.active, "a1");
});

test("the last one who dies of it loses the battle", () => {
  const start = around("vise", [["welder", 3, 2]], [["welder", 10, 2]], { a1: { health: 3 } });
  assert.equal(play(start, go(4)).battle.winner, "defender");
});

test("it is hungry again after two rounds have ended, and takes whoever has most health", () => {
  let state: GameState = around(
    "vise-shut",
    [
      ["welder", 4, 2],
      ["welder", 5, 1],
    ],
    [["welder", 11, 4]],
    { a1: { health: 9 } },
  );
  const heard: BattleEvent[] = [];
  const thing = () => state.battle?.obstacles[key(5)];
  const wait = () => {
    const round = state.battle?.round;
    while (state.battle && state.battle.round === round) {
      const done = play(state, { type: "endTurn", squad: state.battle.active });
      heard.push(...done.events);
      state = { ...state, battle: done.battle };
    }
  };
  wait();
  assert.equal(thing(), "vise-loose");
  const own = state.battle && findSquad(state.battle, "a1");
  assert.ok(state.battle && own);
  assert.equal(biteHarm(rules, state.battle, own), 4);
  assert.equal(plantsIn(rules, state.battle).soon.length, 1);
  assert.equal(snapsAt(rules, state.battle).length, 6);
  wait();
  assert.deepEqual(bitten(heard), ["a2"]);
  assert.equal(thing(), "vise-shut");
});
