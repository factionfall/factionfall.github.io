// Rope bridges (GAME_DESIGN §6). The gangway of `mini` goes from 3,2 to 5,2 over a shaft, held by a cleat at either end.
import assert from "node:assert/strict";
import { test } from "node:test";
import { legalBattleCommands } from "../../../src/core/battle/apply.ts";
import { drawBoard } from "../../../src/core/battle/board.ts";
import { bridgesAt, postsOf } from "../../../src/core/battle/bridge.ts";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import type { StampDef } from "../../../src/story/types.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, refusal, rules } from "../../fixtures/battle.ts";

const gorge: Ground = {
  rules,
  board: readMap({
    id: "gorge",
    legend: { d: "deck", g: "gangway", s: "shaft" },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 s0 s0 s0 s0 d0 d0 d0",
      "d0 d0 d0 g0 g0 g0 d0 d0 d0",
      "d0 d0 s0 s0 s0 s0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
    ],
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row: number) => hexKey(fromOffset(column, row));
const [west, east] = [fromOffset(2, 3), fromOffset(5, 3)];
const cut: Command = { type: "hitObstacle", squad: "a1", target: west };
const bridge = [3, 4, 5].map((column) => key(column, 2));

function start(
  squad: ReturnType<typeof at>,
  foes: readonly ReturnType<typeof at>[],
  more: BattleState["obstacles"] = {},
): GameState {
  const state = battleOf([squad], foes, {}, gorge);
  assert.ok(state.battle);
  const obstacles = { [hexKey(west)]: "cleat", [hexKey(east)]: "cleat", ...more };
  return { ...state, battle: { ...state.battle, obstacles } };
}

/** What the display makes of the events has to be what has happened. */
function checked(state: GameState, command: Command) {
  assert.ok(state.battle);
  const { battle, events } = play(state, command);
  const shown = events.reduce(afterEvent, state.battle);
  const seen = ({ squads, board, obstacles, fires }: BattleState) => [
    squads.map(({ hex, health }) => [hexKey(hex), health]),
    ...[board, obstacles, fires],
  ];
  assert.deepEqual(seen(shown), seen(battle));
  return { battle, events };
}
const groundOf = ({ board }: BattleState) => bridge.map((one) => board[one as keyof typeof board]?.terrain);

test("whoever cuts it loose brings down all of it, with friend and foe", () => {
  const state = start(at("welder", 2, 2), [at("welder", 3, 2), at("welder", 5, 2), at("welder", 8, 4)]);
  const { battle, events } = checked(state, cut);
  assert.deepEqual(groundOf(battle), ["shaft", "shaft", "shaft"]);
  assert.deepEqual(
    ["d1", "d2", "d3"].map((id) => findSquad(battle, id)?.health),
    [0, 0, 20],
  );
  assert.equal(battle.obstacles[hexKey(west)], undefined);
  assert.equal(events.filter(({ type }) => type === "bridgeFell").length, 1);
});

test("nobody cuts what they are standing on, nor from afar", () => {
  assert.equal(refusal(start(at("welder", 3, 2), [at("welder", 8, 4)]), cut), "tooClose");
  assert.equal(refusal(start(at("slinger", 0, 2), [at("welder", 8, 4)]), cut), "outOfRange");
});

test("once it is gone the other post is only in the way", () => {
  const state = start(at("welder", 6, 2), [at("welder", 8, 0)]);
  assert.ok(state.battle);
  const { [hexKey(west)]: _, ...obstacles } = state.battle.obstacles;
  const gone = play({ ...state, battle: { ...state.battle, obstacles } }, { ...cut, target: east }).battle;
  assert.deepEqual(postsOf(rules, gone, fromOffset(4, 2)), []);
  assert.equal(bridgesAt(rules, gone, [fromOffset(4, 2)]).length, 0);
});

test("fire brings it down as well, and whatever stands on it goes with it", () => {
  // A gas canister on the bridge itself, shot at from afar
  const canister = hexKey(fromOffset(4, 2));
  const state = start(at("slinger", 2, 2), [at("welder", 8, 4)], {
    [canister]: "canister",
  });
  const shot: Command = { type: "hitObstacle", squad: "a1", target: fromOffset(4, 2) };
  assert.ok(state.battle);
  assert.ok(
    legalBattleCommands(rules, state.battle).some((one) => JSON.stringify(one) === JSON.stringify(shot)),
  );
  const { battle } = checked(state, shot);
  assert.deepEqual(groundOf(battle), ["shaft", "shaft", "shaft"]);
  assert.ok(bridge.every((one) => !(one in battle.fires)));
});

test("a stamp lies the same way on both sides, and nobody needs the bridge to get across", () => {
  const stamp: StampDef[] = [
    { at: [0, 0], terrain: "gangway" },
    { at: [1, 0], terrain: "gangway" },
    { at: [-1, 1], obstacle: "cleat" },
    { at: [0, 1], terrain: "shaft" },
    { at: [1, 1], terrain: "shaft" },
    { at: [0, -1], terrain: "shaft" },
    { at: [1, -1], terrain: "shaft" },
  ];
  for (let seed = 0; seed < 20; seed++) {
    const { board, obstacles } = drawBoard(
      rules,
      {
        ...{ id: "gorges", columns: 14, rows: 10, ground: "deck" },
        features: [{ stamp, count: [1, 1], columns: [4, 6] }],
      },
      seed,
    );
    const planks = [...board.values()].filter(({ terrain }) => terrain === "gangway");
    assert.equal(planks.length, 4);
    assert.equal(Object.keys(obstacles).length, 2);
    // Two that touch in the middle are one bridge with both posts
    const drawn = { board: Object.fromEntries(board), obstacles } as unknown as BattleState;
    for (const { hex } of planks) assert.ok(postsOf(rules, drawn, hex).length >= 1);
  }
});
