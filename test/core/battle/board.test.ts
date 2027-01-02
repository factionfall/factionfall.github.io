// Boards that are drawn anew for each battle: fair is what looks the same from both edges.
import assert from "node:assert/strict";
import { test } from "node:test";
import { drawBoard, turned } from "../../../src/core/battle/board.ts";
import { DIRECTIONS, findPath, fromOffset, type Hex, hexKey, toOffset } from "../../../src/core/hex.ts";
import { afterBattle, startLadder } from "../../../src/core/ladder.ts";
import { ladderBattle } from "../../../src/core/ladderBattle.ts";
import { groundOf } from "../../../src/core/ladderGround.ts";
import { deploy, ZONE } from "../../../src/core/world/deploy.ts";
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

test("on a loose board the halves differ, but everything is there twice and as far from each army", () => {
  const loose: BoardDef = {
    ...{ ...arcade, loose: 3 },
    features: [
      { terrain: "rubble", height: 1, count: [1, 1], size: [2, 3], columns: [3, 5] },
      { obstacle: "slab", count: [1, 2], columns: [3, 5] },
    ],
  };
  let alike = 0;
  // How much higher the things of the right side lie than those of the left: chance has to treat both the same
  let lean = 0;
  const many = Array.from({ length: 400 }, (_, seed) => seed);
  for (const seed of many) {
    const one = drawBoard(mini, loose, seed);
    const things = [...one.board.values()].map(({ hex }) => ({ hex, what: thing(one, hex) }));
    const columnsOf = (what: string, side: (column: number) => number) =>
      things
        .filter((found) => found.what === what)
        .map(({ hex }) => side(toOffset(hex).column))
        .sort((a, b) => a - b);
    for (const what of ["rubble", "slab"]) {
      const left = columnsOf(what, (column) => column);
      assert.ok(left.length > 0 && left.length % 2 === 0);
      assert.deepEqual(
        left,
        columnsOf(what, (column) => loose.columns - 1 - column),
      );
    }
    if (things.every(({ hex, what }) => thing(one, turned(loose, hex)) === what)) alike++;
    for (const { hex, what } of things) {
      const { column, row } = toOffset(hex);
      if (what !== "deck") lean += Math.sign(column - 5) * (2 * row - loose.rows + 1);
    }
  }
  assert.ok(alike < many.length / 10, `${alike} alike`);
  assert.ok(Math.abs(lean) / many.length < 1, `${lean} in all`);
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

const wide: BoardDef = { ...arcade, columns: 14, rows: 10 };

test("a gate stands in a wall at the back of whoever guards it", () => {
  for (const side of ["attacker", "defender"] as const)
    for (const seed of seeds) {
      const task = { kind: "raze", side, gate: "grille", wall: "mast" } as const;
      const def: BoardDef = { ...wide, features: wide.features.filter(({ obstacle }) => !obstacle), task };
      const { board, obstacles, task: drawnTask } = drawBoard(mini, def, seed);
      assert.ok(drawnTask?.kind === "raze" && drawnTask.side === side);
      const [gate = "0,0"] = drawnTask.at;
      assert.equal(obstacles[gate], "grille");
      const column = (key: string) => toOffset(board.get(key as typeof gate)?.hex ?? assert.fail()).column;
      const guards = side === "attacker" ? wide.columns - 1 : 0;
      assert.deepEqual(
        Object.entries(obstacles).map(([key, what]) => [column(key), what]),
        Object.keys(obstacles).map((key) => [guards, key === gate ? "grille" : "mast"]),
      );
      assert.equal(Object.keys(obstacles).length, 5);
    }
});

test("nobody starts in the wall of a gate, whichever side guards it", () => {
  const army = Array.from({ length: 8 }, (_, index) => ({ id: `s${index}`, unit: "slinger", health: 9 }));
  for (const side of ["attacker", "defender"] as const)
    for (const seed of seeds.slice(0, 8)) {
      const def: BoardDef = { ...wide, task: { kind: "raze", side, gate: "grille", wall: "mast" } };
      const rules = { ...mini, boards: [def] };
      const { board, obstacles, facing } = groundOf(rules, def.id, { seed, fought: 0 });
      const free = new Map([...board].filter(([key]) => !Object.hasOwn(obstacles, key)));
      for (const placed of [deploy(rules, free, "attacker", army), facing(free, army)]) {
        assert.equal(placed.length, army.length);
        for (const { hex } of placed) assert.ok(free.has(hexKey(hex)), `${side} ${seed}: ${hexKey(hex)}`);
      }
    }
});

test("a banner stands in front of the others, and home is the own edge", () => {
  for (const side of ["attacker", "defender"] as const) {
    const def: BoardDef = { ...wide, task: { kind: "fetch", side, thing: "pennant" } };
    const { board, obstacles, task } = drawBoard(mini, def, 3);
    assert.ok(task?.kind === "fetch" && task.bearer === null && task.side === side);
    const columnOf = (key: keyof typeof obstacles) => toOffset(board.get(key)?.hex ?? assert.fail()).column;
    const [at] = (Object.keys(obstacles) as (keyof typeof obstacles)[]).filter(
      (key) => obstacles[key] === "pennant",
    );
    assert.equal(at && columnOf(at), side === "attacker" ? wide.columns - 2 - ZONE : ZONE + 1);
    assert.deepEqual(task.to.map(columnOf), Array(4).fill(side === "attacker" ? 0 : wide.columns - 1));
  }
});
