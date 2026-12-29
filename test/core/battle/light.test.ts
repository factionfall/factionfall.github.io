// Beams and mirrors (GAME_DESIGN §6). The searchlight of `mini` shines to the east for 4, foils throw its beam to the side.
import assert from "node:assert/strict";
import { test } from "node:test";
import { legalBattleCommands } from "../../../src/core/battle/apply.ts";
import { raysOf } from "../../../src/core/battle/light.ts";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey, toOffset } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, refusal, rules } from "../../fixtures/battle.ts";

const roof: Ground = {
  rules,
  board: readMap({
    id: "roof",
    legend: { d: "deck" },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d1 d0",
      "d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0",
    ],
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row: number) => hexKey(fromOffset(column, row));
const mirror = fromOffset(3, 2);
const turn: Command = { type: "hitObstacle", squad: "a1", target: mirror };

function start(obstacles: BattleState["obstacles"], ...foes: ReturnType<typeof at>[]): GameState {
  const state = battleOf([at("welder", 2, 1)], [at("welder", 6, 4), ...foes], {}, roof);
  assert.ok(state.battle);
  return { ...state, battle: { ...state.battle, obstacles } };
}
/** Column and row of all hexes in the light. */
function lit(state: GameState): string[] {
  assert.ok(state.battle);
  return raysOf(rules, state.battle).flatMap(({ way }) =>
    way.map((hex) => `${toOffset(hex).column},${toOffset(hex).row}`),
  );
}
/** What the display makes of the events has to be what has happened. */
function checked(state: GameState, command: Command) {
  assert.ok(state.battle);
  const { battle, events, state: next } = play(state, command);
  const shown = events.reduce(afterEvent, state.battle);
  const seen = ({ squads, obstacles }: BattleState) => [squads.map(({ health }) => health), obstacles];
  assert.deepEqual(seen(shown), seen(battle));
  return { battle, events, next };
}

test("a beam goes straight on, up to an obstacle, higher ground or the edge", () => {
  const lamp = { [key(0, 2)]: "searchlight" };
  assert.deepEqual(lit(start(lamp)), ["1,2", "2,2", "3,2", "4,2"]);
  assert.deepEqual(lit(start({ ...lamp, [key(3, 2)]: "drum" })), ["1,2", "2,2"]);
  assert.deepEqual(lit(start({ [key(4, 1)]: "searchlight" })), ["5,1", "6,1"]);
});

test("mirrors throw it to the side, one after the other, and from behind as well", () => {
  const lamp = { [key(0, 2)]: "searchlight" };
  assert.deepEqual(lit(start({ ...lamp, [key(3, 2)]: "foil-up" })), ["1,2", "2,2", "3,2", "3,1", "4,0"]);
  assert.deepEqual(lit(start({ ...lamp, [key(3, 2)]: "foil-down" })), ["1,2", "2,2", "3,2", "3,3", "4,4"]);
  // Up from the first, and to the right again from the second
  const both = { ...lamp, [key(2, 2)]: "foil-up", [key(2, 1)]: "foil-up" };
  assert.deepEqual(lit(start(both)), ["1,2", "2,2", "2,1", "3,1", "4,1", "5,1", "6,1"]);
});

test("whoever stands in it when a round ends is burnt, past the armour, friend and foe", () => {
  let state = start({ [key(1, 1)]: "searchlight" }, at("welder", 4, 1));
  let light = 0;
  while (state.battle?.round === 1) {
    const { events, next } = checked(state, { type: "endTurn", squad: state.battle.active });
    light += events.filter(({ type }) => type === "lightShone").length;
    state = next;
  }
  assert.ok(state.battle);
  assert.equal(light, 1);
  assert.deepEqual(
    ["a1", "d1", "d2"].map((id) => state.battle && findSquad(state.battle, id)?.health),
    [16, 20, 16],
  );
});

test("a mirror that is turned burns whoever is on the new way at once, and nobody before it", () => {
  const obstacles = { [key(0, 2)]: "searchlight", [hexKey(mirror)]: "foil-up" };
  const state = start(obstacles, at("welder", 3, 3), at("welder", 1, 2));
  assert.ok(state.battle);
  assert.ok(legalBattleCommands(rules, state.battle).some(({ type }) => type === "hitObstacle"));
  const { battle, events } = checked(state, turn);
  assert.equal(battle.obstacles[hexKey(mirror)], "foil-down");
  assert.deepEqual(
    ["d1", "d2", "d3"].map((id) => findSquad(battle, id)?.health),
    [20, 16, 20],
  );
  assert.deepEqual(
    events.slice(0, 2).map(({ type }) => type),
    ["mirrorTurned", "squadHarmed"],
  );
});

test("not in the dark, and only from beside", () => {
  assert.equal(refusal(start({ [hexKey(mirror)]: "foil-up" }), turn), "noEffect");
  const far = { [key(0, 4)]: "searchlight", [key(4, 4)]: "foil-up" };
  assert.equal(refusal(start(far), { ...turn, target: fromOffset(4, 4) }), "outOfRange");
});
