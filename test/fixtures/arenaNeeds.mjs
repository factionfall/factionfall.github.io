// Some puzzles are about one thing on the board: a way round it would spoil them. Shared by several test files, see arenaPuzzles.mjs.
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
  squadsSwapped: ["riddle-changing-places", "riddle-one-each", "riddle-fetched-out", "riddle-frying-pan"],
  dollPricked: ["riddle-long-arm", "riddle-make-room", "riddle-front-row"],
  totemTurned: ["riddle-borrowed-strength"],
  squadHurled: ["riddle-over-the-fence", "riddle-express-delivery", "riddle-grand-entrance"],
  plantSnapped: ["riddle-weeds", "riddle-side-salad"],
  sleeperStirred: ["riddle-wake-up-call", "riddle-morning-grouch", "riddle-knock-twice"],
  obstacleRolled: ["riddle-fire-and-ice", "riddle-caught-cold"],
  glovePunched: ["riddle-handle-with-care", "riddle-left-right", "riddle-do-not-open"],
  hookCast: [
    "riddle-small-fry",
    "riddle-off-the-hook",
    "riddle-big-fish",
    "riddle-ice-fishing",
    "riddle-hook-line",
  ],
  boomerangThrown: [
    "riddle-into-the-loop",
    "riddle-there-and-back",
    "riddle-around-the-corner",
    "riddle-flying-visit",
    "riddle-scenic-flight",
  ],
  tubSpilled: [
    "riddle-one-wash",
    "riddle-clean-sweep",
    "riddle-double-rinse",
    "riddle-slippery-slope",
    "riddle-soft-soap",
  ],
  hitSpared: ["riddle-last-straw", "riddle-no-kidding"],
  squadTossed: ["riddle-counterweight", "riddle-launch", "riddle-ups-and-downs"],
};

const SHARES = 3;

/** `share`: from 0. Together the files test every one of them. */
export function testNeeds(share) {
  test(`puzzles about one thing cannot be solved without it (${share + 1} of ${SHARES})`, async () => {
    const arena = await readPack(join(storiesRoot, "arena"));
    const all = Object.entries(needs).flatMap(([without, ids]) => ids.map((id) => ({ without, id })));
    for (const { without, id } of all.filter((_, at) => at % SHARES === share)) {
      const def = arena.battles.find((one) => one.id === id);
      assert.equal(solve(arena, startOf(arena, def), { without }).lines, 0, id);
    }
  });
}
