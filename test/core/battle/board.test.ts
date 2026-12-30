// Boards that are drawn anew for each battle: fair is what looks the same from both edges.
import assert from "node:assert/strict";
import { test } from "node:test";
import { drawBoard, turned } from "../../../src/core/battle/board.ts";
import { DIRECTIONS, findPath, fromOffset, type Hex, hexKey, toOffset } from "../../../src/core/hex.ts";
import { afterBattle, startLadder } from "../../../src/core/ladder.ts";
import { ladderBattle } from "../../../src/core/ladderBattle.ts";
import { ZONE } from "../../../src/core/world/deploy.ts";
import type { BoardDef, LadderDef, TaskDef } from "../../../src/story/types.ts";
import mini from "../../fixtures/stories/mini/story.ts";

const arcade: BoardDef = mini.boards[0] ?? assert.fail();
const seeds = Array.from({ length: 40 }, (_, seed) => seed);
const drawn = seeds.map((seed) => drawBoard(mini, arcade, seed));
const thing = ({ board, obstacles }: (typeof drawn)[number], hex: Hex) =>
  obstacles[hexKey(hex)] ?? board.get(hexKey(hex))?.terrain;

test("a turn by half keeps neighbours neighbours, and twice is where it began", () => {
  const hex = fromOffset(3, 1);
  assert.deepEqual(turned(arcade, turned(arcade, hex)), hex);
  assert.deepEqual(toOffset(turned(arcade, hex)), { column: 7, row: 4 });
  const next = turned(arcade, { q: hex.q, r: hex.r + 1 });
  assert.deepEqual(next, { q: turned(arcade, hex).q, r: turned(arcade, hex).r - 1 });
});

test("a board looks the same from both edges", () => {
  for (const one of drawn) {
    assert.equal(one.board.size, arcade.columns * arcade.rows);
    for (const { hex } of one.board.values()) assert.equal(thing(one, turned(arcade, hex)), thing(one, hex));
  }
});

test("the same seed gives the same board, others give others", () => {
  assert.deepEqual(drawBoard(mini, arcade, 7), drawn[7]);
  const looks = new Set(drawn.map((one) => [...one.board.values()].map(({ hex }) => thing(one, hex)).join()));
  assert.ok(looks.size > 30, `${looks.size} different ones`);
});

test("where the armies stand, there is nothing but ground", () => {
  for (const one of drawn) {
    for (const { hex } of one.board.values()) {
      const { column } = toOffset(hex);
      if (column < ZONE || column >= arcade.columns - ZONE) assert.equal(thing(one, hex), "deck");
    }
  }
});

test("hills rise by one level, the same on both sides, and nowhere else", () => {
  const hills = {
    ...arcade,
    features: [{ terrain: "rubble", height: 1, count: [2, 2], columns: [3, 5] }],
  } as const;
  for (const seed of seeds.slice(0, 10)) {
    const { board } = drawBoard(mini, hills, seed);
    const high = [...board.values()].filter(({ height }) => height > 0);
    assert.equal(high.length, 4);
    for (const { hex, terrain, height } of board.values()) {
      assert.equal(height, terrain === "rubble" ? 1 : 0);
      assert.equal(board.get(hexKey(turned(hills, hex)))?.height, height);
    }
  }
});

test("no single hex closes the way, even where there is hardly room", () => {
  // Would fill the middle twice over
  const full = { ...arcade, features: [{ obstacle: "slab", count: [20, 20], columns: [3, 5] }] } as const;
  for (const seed of seeds.slice(0, 10)) {
    const { board, obstacles } = drawBoard(mini, full, seed);
    const way = (closed?: string) =>
      findPath(fromOffset(0, 0), fromOffset(10, 5), (_, to) => {
        const key = hexKey(to);
        return board.has(key) && !obstacles[key] && key !== closed ? 1 : null;
      });
    assert.ok(Object.keys(obstacles).length > 0);
    for (const hex of way()?.hexes.slice(1, -1) ?? assert.fail("no way")) assert.ok(way(hexKey(hex)));
  }
});

test("in a ladder each battle has its own board, and equal armies stand equally", () => {
  const foes = [0, 1, 1].map((role) => ({ role, rank: 1 }));
  const def: LadderDef = {
    ...(mini.ladders[0] as LadderDef),
    armies: { amber: ["welder", "slinger"], violet: ["welder", "slinger"] },
    steps: [{ map: "arcade", joins: [0], reward: {}, foes }],
  };
  const squads = ["welder", "slinger", "slinger"].map((unit, index) => ({
    ...{ id: `a${index + 1}`, unit, experience: 0 },
  }));
  const state = { ...startLadder(def, { faction: "amber", difficulty: "normal", seed: 5 }), squads };
  const battle = ladderBattle(mini, def, state).battle;
  const hexes = (side: string) => battle?.squads.filter((one) => one.side === side).map(({ hex }) => hex);
  assert.deepEqual(
    hexes("defender"),
    hexes("attacker")?.map((hex) => turned(arcade, hex)),
  );
  // Whoever leaves a battle and comes back finds it as it was, after a defeat there is another
  assert.deepEqual(ladderBattle(mini, def, state).battle, battle);
  const again = ladderBattle(mini, def, { ...state, fought: 1 }).battle;
  assert.notDeepEqual([again?.board, again?.obstacles], [battle?.board, battle?.obstacles]);
});

test("what is spaced stands in a straight line, with a hex between each two", () => {
  const masts = { obstacle: "mast", count: [1, 1], size: [3, 3], columns: [3, 6], spaced: true } as const;
  const def: BoardDef = { ...arcade, columns: 14, rows: 10, features: [masts] };
  for (const seed of seeds) {
    const { board, obstacles } = drawBoard(mini, def, seed);
    const hexes = [...board.values()].flatMap(({ hex }) => (obstacles[hexKey(hex)] ? [hex] : []));
    assert.equal(hexes.length, 6);
    // Each line has one in the middle, with the other two on opposite sides of it
    const middles = hexes.filter((hex) =>
      DIRECTIONS.slice(0, 3).some(({ q, r }) =>
        [2, -2].every((far) => hexes.some((one) => one.q === hex.q + far * q && one.r === hex.r + far * r)),
      ),
    );
    assert.ok(middles.length >= 2, `seed ${seed}`);
  }
});

/** The first battle of a ladder, against as many, on the arcade with a task. */
function tasked(task: TaskDef) {
  const rules = { ...mini, boards: [{ ...arcade, task }] };
  const def: LadderDef = {
    ...(mini.ladders[0] as LadderDef),
    armies: { amber: ["welder", "slinger"], violet: ["welder", "slinger"] },
    steps: [{ map: "arcade", joins: [0], reward: {}, foes: [{ role: 0, rank: 1 }] }],
  };
  const squads = [{ id: "a1", unit: "welder", experience: 0 }];
  const state = { ...startLadder(def, { faction: "amber", difficulty: "normal", seed: 5 }), squads };
  return { rules, def, state, battle: ladderBattle(rules, def, state).battle ?? assert.fail() };
}

test("a guest comes with one army, has to get to the other edge, and is gone after the battle", () => {
  for (const side of ["attacker", "defender"] as const) {
    const { rules, def, state, battle } = tasked({ kind: "escort", side, unit: "medic" });
    const { task } = battle;
    assert.ok(task?.kind === "escort" && task.side === side);
    const guests = battle.squads.filter(({ unit }) => unit === "medic");
    assert.deepEqual(
      guests.map((one) => [one.id, one.side]),
      [[task.squad, side]],
    );
    const columns = task.to.map((key) => toOffset(battle.board[key]?.hex ?? assert.fail()).column);
    assert.deepEqual(
      columns,
      columns.map(() => (side === "attacker" ? arcade.columns - 1 : 0)),
    );
    assert.ok(columns.length > 0);
    const after = afterBattle(rules, def, state, { ...battle, winner: "attacker" });
    assert.deepEqual(
      after.state.squads.map(({ id }) => id),
      ["a1"],
    );
  }
});

test("a side that only has to hold out has nobody with it", () => {
  const task = { kind: "hold", side: "attacker", rounds: 6 } as const;
  const { battle } = tasked(task);
  assert.deepEqual(battle.task, task);
  assert.equal(battle.squads.length, 2);
});
