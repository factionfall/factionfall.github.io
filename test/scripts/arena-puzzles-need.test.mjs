// Some puzzles are about one thing on the board: a way round it would spoil them.
import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { solve, startOf } from "../../scripts/lib/puzzle.mjs";
import { readPack, storiesRoot } from "../../scripts/lib/stories.mjs";

const needs = {
  squadBounced: ["riddle-return-flight", "riddle-boomerang", "riddle-special-delivery"],
  obstacleToppled: ["riddle-chain-reaction", "riddle-timber", "riddle-last-support"],
  ringSpun: ["riddle-carousel", "riddle-musical-chairs", "riddle-two-wheels"],
  groundBurnt: ["riddle-wildfire", "riddle-oil-trail", "riddle-oil-change"],
  floodCame: ["riddle-high-water", "riddle-washed-away", "riddle-sluice"],
};

test("puzzles about mushrooms, columns, turntables, oil and dams cannot be solved without them", async () => {
  const arena = await readPack(join(storiesRoot, "arena"));
  for (const [without, ids] of Object.entries(needs))
    for (const id of ids) {
      const def = arena.battles.find((one) => one.id === id);
      assert.equal(solve(arena, startOf(arena, def), { without }).lines, 0, id);
    }
});
