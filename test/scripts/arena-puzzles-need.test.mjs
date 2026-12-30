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
  // Only what rolls into somebody, a keg does not
  obstacleRammed: ["riddle-boarding", "riddle-timetable", "riddle-express"],
  bridgeFell: ["riddle-last-crossing", "riddle-burnt-bridges", "riddle-loose-ends"],
  snowSlid: ["riddle-quiet-please", "riddle-black-run", "riddle-snowball"],
  mirrorTurned: ["riddle-bright-idea", "riddle-spotlight", "riddle-hall-of-lights"],
  squadRescued: ["riddle-pull-me-out", "riddle-all-for-one", "riddle-nick-of-time"],
  squadTossed: ["riddle-counterweight", "riddle-launch", "riddle-ups-and-downs"],
};

test("puzzles about mushrooms, columns, turntables, oil, dams, carts, seesaws, bridges, snow, mirrors and quicksand cannot be solved without them", async () => {
  const arena = await readPack(join(storiesRoot, "arena"));
  for (const [without, ids] of Object.entries(needs))
    for (const id of ids) {
      const def = arena.battles.find((one) => one.id === id);
      assert.equal(solve(arena, startOf(arena, def), { without }).lines, 0, id);
    }
});
