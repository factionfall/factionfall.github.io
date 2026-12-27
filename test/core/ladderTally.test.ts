import assert from "node:assert/strict";
import { test } from "node:test";
import type { Achieved } from "../../src/core/ladderBadges.ts";
import { counted, readTally, titlesOf } from "../../src/core/ladderTally.ts";
import type { LadderDef } from "../../src/story/types.ts";
import mini from "../fixtures/stories/mini/story.ts";

const battle = (more: Partial<Achieved>): Achieved => ({
  ...{ won: true, rounds: 5, own: 3, foes: 3, lost: 1, chasm: 0, blast: 0, lever: 0, ground: 0 },
  ...{ routed: 0, leaders: 0, warded: 0, blow: 0, tier: 0, circle: false, finished: null },
  ...more,
});

test("most of it adds up, the largest blast and the strongest blow do not", () => {
  const first = counted(undefined, battle({ chasm: 2, blast: 3, blow: 20 }));
  const both = counted(first, battle({ chasm: 1, blast: 2, blow: 25, lost: 0 }));
  assert.deepEqual(both, {
    ...{ battles: 2, rounds: 10, lost: 1, chasm: 3, ground: 0, warded: 0, leaders: 0, blast: 3, blow: 25 },
  });
});

test("a title is there as soon as it has been earned", () => {
  const [base] = mini.ladders as unknown as readonly LadderDef[];
  assert.ok(base);
  const def: LadderDef = { ...base, titles: [{ id: "bouncer", of: "chasm", count: 3 }] };
  const two = counted(undefined, battle({ chasm: 2 }));
  assert.deepEqual(titlesOf(def, two), []);
  assert.deepEqual(
    titlesOf(def, counted(two, battle({ chasm: 1 }))).map(({ id }) => id),
    ["bouncer"],
  );
  assert.deepEqual(titlesOf(base, two), []);
});

test("from storage whole or not at all", () => {
  const tally = counted(undefined, battle({ chasm: 2 }));
  assert.deepEqual(readTally(JSON.parse(JSON.stringify(tally))), tally);
  for (const broken of [undefined, null, 3, {}, { ...tally, chasm: -1 }, { ...tally, blow: "9" }])
    assert.equal(readTally(broken), undefined);
});
