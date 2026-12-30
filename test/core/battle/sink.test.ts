// Quicksand (GAME_DESIGN §6). The sludge of `mini` takes 1 of the 3 movement points of a welder.
import assert from "node:assert/strict";
import { test } from "node:test";
import { legalBattleCommands } from "../../../src/core/battle/apply.ts";
import { moveTargets } from "../../../src/core/battle/move.ts";
import { type BattleState, findSquad, type Squad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { distance, fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, refusal, rules } from "../../fixtures/battle.ts";

const FIRM = "d0 d0 d0 d0 d0 d0 d0 d0 d0";
const pit = (...rows: string[]): Ground => ({
  rules,
  board: readMap({
    id: "pit",
    legend: { d: "deck", s: "sludge", b: "bulkhead", w: "wires" },
    rows,
  }),
  attacker: "amber",
  defender: "violet",
});
const pond = pit(
  FIRM,
  "d0 d0 s0 s0 s0 d0 d0 d0 d0",
  "d0 d0 s0 s0 s0 d0 d0 d0 d0",
  "d0 d0 s0 s0 s0 d0 d0 d0 d0",
  FIRM,
);
/** a1 stands in the middle of the pond, a2 beside it on firm ground, and the enemy is far away. */
const scene = (change: Readonly<Record<string, Partial<Squad>>> = {}, ground = pond) =>
  battleOf([at("welder", 3, 2), at("welder", 1, 2)], [at("welder", 8, 0)], change, ground);

/** What the display makes of the events has to be what has happened. */
function checked(state: GameState, ...commands: Command[]) {
  assert.ok(state.battle);
  const result = play(state, ...commands);
  const seen = ({ squads }: BattleState) => squads.map((one) => [hexKey(one.hex), one.health, one.sunk]);
  assert.deepEqual(seen(result.events.reduce(afterEvent, state.battle)), seen(result.battle));
  return { ...result, one: (id: string) => findSquad(result.battle, id) as Squad };
}

/** Everybody passes their turn on until a round is over. */
function rounds(state: GameState, count: number) {
  let now = state;
  const until = (state.battle?.round ?? 0) + count;
  while ((now.battle?.round ?? 99) < until && !now.battle?.winner)
    now = checked(now, { type: "endTurn", squad: now.battle?.active ?? "" }).state;
  assert.ok(now.battle);
  return now;
}
const depth = (state: GameState, id = "a1") => findSquad(state.battle as BattleState, id)?.sunk;

test("whoever ends a turn there is slower, then stuck, then lost", () => {
  const start = scene();
  const reach = (state: GameState) => {
    const squad = findSquad(state.battle as BattleState, "a1") as Squad;
    return Math.max(
      0,
      ...moveTargets(rules, state.battle as BattleState, squad).map((hex) => distance(hex, squad.hex)),
    );
  };
  const states = [start, rounds(start, 1), rounds(start, 2), rounds(start, 3)];
  assert.deepEqual(
    states.map((state) => depth(state)),
    [0, 1, 2, 3],
  );
  assert.deepEqual(states.slice(0, 3).map(reach), [3, 2, 0]);
  assert.equal(findSquad(states[3]?.battle as BattleState, "a1")?.health, 0);
  // Everybody else is still there, on firm ground
  assert.equal(depth(states[3] as GameState, "a2"), 0);
});

test("it does not matter how much health is left, nor a shield, and it can decide the battle", () => {
  const state = scene({ a1: { sunk: 2, shield: 30 }, a2: { health: 0 } });
  const { battle, events } = checked(state, { type: "endTurn", squad: "a1" });
  assert.equal(battle.winner, "defender");
  assert.deepEqual(
    events.map(({ type }) => type),
    ["squadDefended", "squadSank", "squadRouted", "battleEnded"],
  );
});

test("whoever only waits does not sink yet", () => {
  const { battle } = checked(scene(), { type: "wait", squad: "a1" });
  assert.equal(findSquad(battle, "a1")?.sunk, 0);
});

test("a stunned one sinks as well, because its turn ends too", () => {
  const state = scene({ a1: { sunk: 1, stun: "coming" }, a2: { acted: true }, d1: { acted: true } });
  assert.ok(state.battle);
  const now = { ...state, battle: { ...state.battle, active: "d1" } };
  const { one } = checked(now, { type: "endTurn", squad: "d1" });
  assert.equal(one("a1").sunk, 2);
});

test("on firm ground it is over, also if the way only leads over it", () => {
  const out = checked(scene({ a1: { sunk: 1 } }), { type: "moveSquad", squad: "a1", to: fromOffset(3, 0) });
  assert.deepEqual(
    [out.one("a1").sunk, out.events.map(({ type }) => type)],
    [0, ["squadMoved", "squadSurfaced"]],
  );
  const further = checked(scene({ a1: { sunk: 1 } }), {
    type: "moveSquad",
    squad: "a1",
    to: fromOffset(3, 1),
  });
  assert.equal(further.one("a1").sunk, 1);
});

test("somebody who is stuck can still strike, and hears why they cannot walk", () => {
  const state = battleOf([at("welder", 3, 2)], [at("welder", 4, 2)], { a1: { sunk: 2 } }, pond);
  assert.equal(refusal(state, { type: "moveSquad", squad: "a1", to: fromOffset(2, 2) }), "stuck");
  assert.ok(legalBattleCommands(rules, state.battle as BattleState).some(({ type }) => type === "attack"));
});

test("a friend beside them pulls them out, onto firm ground beside the friend", () => {
  const state = battleOf(
    [at("welder", 1, 2), at("welder", 2, 2)],
    [at("welder", 8, 0)],
    { a2: { sunk: 2 } },
    pond,
  );
  const pull: Command = { type: "rescueSquad", squad: "a1", target: "a2" };
  assert.ok(
    legalBattleCommands(rules, state.battle as BattleState).some(({ type }) => type === "rescueSquad"),
  );
  const { one, events } = checked(state, pull);
  assert.equal(one("a2").sunk, 0);
  assert.equal(distance(one("a2").hex, one("a1").hex), 1);
  assert.equal(events[0]?.type, "squadRescued");
  // It costs the turn of the friend
  assert.equal(one("a1").acted, true);
});

test("nobody pulls enemies, somebody far away, who stands firm, or while they are stuck themselves", () => {
  const pull = (target: string): Command => ({ type: "rescueSquad", squad: "a1", target });
  const place = (change: Readonly<Record<string, Partial<Squad>>>, column = 2) =>
    battleOf([at("welder", 3, 2), at("welder", column, 2)], [at("welder", 4, 2)], change, pond);
  assert.equal(refusal(place({ d1: { sunk: 1 } }), pull("d1")), "noTarget");
  assert.equal(refusal(place({ a2: { sunk: 0 } }), pull("a2")), "noEffect");
  assert.equal(refusal(place({ a2: { sunk: 1 } }, 1), pull("a2")), "outOfRange");
  assert.equal(refusal(place({ a1: { sunk: 2 }, a2: { sunk: 1 } }), pull("a2")), "stuck");
  // Only quicksand around the one who pulls
  assert.equal(refusal(place({ a2: { sunk: 1 } }), pull("a2")), "noRoom");
});

test("the ground where they come out does what it does to everybody", () => {
  const walled = pit(
    "b0 b0 b0 b0 b0 b0 b0 b0 d0",
    "b0 b0 b0 b0 b0 b0 b0 b0 d0",
    "b0 w0 d0 s0 b0 b0 b0 b0 d0",
    "b0 b0 b0 b0 b0 b0 b0 b0 d0",
  );
  const state = battleOf(
    [at("welder", 2, 2), at("welder", 3, 2)],
    [at("welder", 8, 0)],
    { a2: { sunk: 1 } },
    walled,
  );
  const { one } = checked(state, { type: "rescueSquad", squad: "a1", target: "a2" });
  assert.deepEqual([one("a2").hex, one("a2").health], [fromOffset(1, 2), 16]);
});

test("a shove onto firm ground helps as well", () => {
  // The winch pushes the welder out of the pond
  const state = battleOf([at("winch", 3, 2)], [at("welder", 4, 2)], { d1: { sunk: 2 } }, pond);
  const { one } = checked(state, {
    ...{ type: "useAbility", squad: "a1", ability: 1 },
    target: fromOffset(4, 2),
  });
  assert.equal(one("d1").sunk, 0);
});
