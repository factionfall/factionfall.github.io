// The puzzle of the day (GAME_DESIGN §6), with the ladder of `mini`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { addSolved, readRiddles, riddleOn, streakOn } from "../../src/core/ladderRiddles.ts";
import { puzzleCode } from "../../src/core/puzzleCode.ts";
import { emptyDraft, raise } from "../../src/core/puzzleDraft.ts";
import type { LadderDef } from "../../src/story/types.ts";
import mini from "../fixtures/stories/mini/story.ts";

const ladder: LadderDef = mini.ladders?.[0] ?? assert.fail();
/** Two weeks of boards that differ in one hill. */
const whole = Array.from({ length: 14 }, (_, at) => puzzleCode(mini, raise(emptyDraft(mini, ladder), at)));
const def = { ...ladder, riddles: whole.map((code) => code.replace(/\.[^.]*$/, "")) };
/** Monday, 4 January 2027. */
const MONDAY = Date.UTC(2027, 0, 4) / 86_400_000;

test("a week begins on Monday, the weeks follow each other and begin anew", () => {
  const week = Array.from({ length: 15 }, (_, at) => whole.indexOf(riddleOn(mini, def, MONDAY + at) ?? ""));
  const [first = -1] = week;
  assert.equal(first % 7, 0);
  assert.deepEqual(
    week,
    week.map((_, at) => (first + at) % 14),
  );
});

test("a story without them has none, and neither has one with less than a week", () => {
  assert.equal(riddleOn(mini, ladder, MONDAY), null);
  assert.equal(riddleOn(mini, { ...def, riddles: def.riddles.slice(0, 6) }, MONDAY), null);
});

test("days in a row count once each, and a missed one ends them", () => {
  let record = readRiddles(null);
  for (const day of [10, 11, 11, 12]) record = addSolved(record, day);
  assert.deepEqual(record, { solvedOn: 12, streak: 3 });
  assert.deepEqual([streakOn(record, 12), streakOn(record, 13), streakOn(record, 14)], [3, 3, 0]);
  assert.deepEqual(addSolved(record, 14), { solvedOn: 14, streak: 1 });
});

test("what the device remembers can be broken", () => {
  for (const stored of [null, 3, "x", {}, { solvedOn: -1, streak: 2 }, { solvedOn: 5, streak: 1.5 }])
    assert.deepEqual(readRiddles(stored), { solvedOn: 0, streak: 0 });
  assert.deepEqual(readRiddles({ solvedOn: 5, streak: 2 }), { solvedOn: 5, streak: 2 });
});
