import assert from "node:assert/strict";
import { test } from "node:test";
import { findLadder, type LadderState, recruitsOf, rosterOf, startLadder } from "../../src/core/ladder.ts";
import { fusionsOf, merge, mergersOf } from "../../src/core/ladderMerge.ts";
import { readLadder } from "../../src/core/ladderRead.ts";
import type { LadderDef } from "../../src/story/types.ts";
import mini from "../fixtures/stories/mini/story.ts";

// Two of the first rank become a launcher, which is what a welder rises to
const roster = findLadder(mini, "roster") as LadderDef;
const armies = { ...roster.armies, amber: ["slinger", "medic", "welder"] };
const steps = roster.steps.map((step) => ({ ...step, joins: [0, 1, 2] }));
const toLauncher = { role: 2, to: 2, of: [0, 1], from: 1, cost: { credits: 9 } };
const def: LadderDef = { ...roster, armies, steps, merges: [toLauncher] };

const army = (units: readonly string[], more: Partial<LadderState> = {}): LadderState => ({
  ...startLadder(def, { faction: "amber", difficulty: "normal", seed: 1 }),
  squads: units.map((unit, index) => ({ id: `a${index + 1}`, unit, experience: 5 })),
  ...more,
});
const ids = (state: LadderState, ladder: LadderDef = def) =>
  mergersOf(mini, ladder, state, 0).map(({ id }) => id);

test("two of different roles can merge, and nobody who has become one already", () => {
  assert.deepEqual(ids(army(["slinger", "medic", "slinger"])), ["a1", "a2", "a3"]);
  assert.deepEqual(ids(army(["slinger", "slinger"])), []);
  assert.deepEqual(ids(army(["slinger", "welder"])), []);
  assert.deepEqual(ids(army(["slinger", "launcher"])), []);
  assert.deepEqual(ids(army(["slinger", "medic"]), roster), [], "the story has to want it");
  assert.deepEqual(ids(army(["slinger", "medic"]), { ...def, merges: [{ ...toLauncher, from: 2 }] }), []);
  // It has to be unlocked first
  const joins = steps.map((step) => ({ ...step, joins: [0, 1] }));
  const later = { ...def, steps: joins, unlocks: [{ role: 2, wins: 5, from: 1 }] };
  assert.deepEqual(ids(army(["slinger", "medic"]), later), []);
});

test("exactly two, and only of different roles", () => {
  const state = army(["slinger", "medic", "slinger"]);
  const forms = (...chosen: string[]) => fusionsOf(mini, def, state, 0, chosen).map(({ unit }) => unit);
  assert.deepEqual(forms("a1", "a2"), ["launcher"]);
  for (const chosen of [["a1"], ["a1", "a3"], ["a1", "a1"], ["a1", "a2", "a3"], ["a1", "a9"]])
    assert.deepEqual(forms(...chosen), [], chosen.join());
});

test("the new one takes the first place, costs its price and keeps the higher level", () => {
  const state = army(["slinger", "medic", "slinger"], { purse: { credits: 10 } });
  const [first, second, third] = state.squads;
  assert.ok(first && second && third);
  const levels = { ...state, squads: [{ ...first, level: 1 }, { ...second, level: 2 }, third] };
  const after = merge(mini, def, levels, 0, ["a2", "a1"], "launcher");
  const from = [{ unit: "slinger" }, { unit: "medic" }];
  assert.deepEqual(after.squads, [{ id: "a1", unit: "launcher", experience: 0, level: 2, from }, third]);
  assert.deepEqual(after.purse, { credits: 1 });
  assert.throws(() => merge(mini, def, after, 0, ["a1", "a3"], "launcher"), /cannot become/);
  assert.throws(() => merge(mini, def, levels, 0, ["a1", "a2"], "medic"), /cannot become/);
  assert.throws(() => merge(mini, def, { ...levels, purse: {} }, 0, ["a1", "a2"], "launcher"), /Too little/);
  const plain = merge(mini, def, state, 0, ["a1", "a2"], "launcher");
  assert.deepEqual(readLadder(mini, def, JSON.parse(JSON.stringify(plain))), plain);
});

// A role that nobody can recruit, and one more that only those who have merged can become
const higher: LadderDef = {
  ...def,
  armies: { ...armies, amber: ["slinger", "medic", "welder", "winch", "chemist"] },
  merges: [
    toLauncher,
    { role: 3, to: 1, of: [0, 1, 2], from: 1, with: [1], battle: 2, cost: { credits: 4 } },
    { role: 4, to: 1, of: [2, 3], from: 1, cost: { credits: 20 } },
  ],
};

test("who the two are decides what they can become", () => {
  const state = army(["slinger", "medic", "welder"], { won: 1 });
  const forms = (...chosen: string[]) => fusionsOf(mini, higher, state, 0, chosen);
  const winch = { unit: "winch", cost: { credits: 4 } };
  assert.deepEqual(forms("a1", "a2"), [{ unit: "launcher", cost: { credits: 9 } }, winch]);
  assert.deepEqual(forms("a2", "a3"), [winch]);
  assert.deepEqual(forms("a1", "a3"), [], "nobody of them is a medic");
  const early = fusionsOf(mini, higher, { ...state, won: 0 }, 0, ["a2", "a3"]);
  assert.deepEqual(early, [], "not before battle 2");
});

test("those who have merged can go on, and nobody can recruit them", () => {
  const state = army(["slinger", "medic", "welder"], { won: 1, purse: { credits: 30 } });
  const once = merge(mini, higher, state, 0, ["a1", "a2"], "winch");
  const twice = merge(mini, higher, once, 0, ["a1", "a3"], "chemist");
  const from = [{ unit: "winch", from: [{ unit: "slinger" }, { unit: "medic" }] }, { unit: "welder" }];
  assert.deepEqual(twice.squads, [{ id: "a1", unit: "chemist", experience: 0, from }]);
  // Storage keeps them, but nobody whom the story does not know any more
  const stored = (of: unknown) =>
    readLadder(mini, higher, { ...twice, squads: [{ ...twice.squads[0], from: of }] })?.squads[0]?.from;
  assert.deepEqual(stored(from), from);
  assert.deepEqual(stored([{ unit: "ghost", from }, null, { unit: "welder" }]), undefined);
  assert.deepEqual(stored([{ unit: "ghost" }, { unit: "welder", name: "x" }]), [{ unit: "welder" }]);
  for (const wrong of ["welder", [], {}, [7]]) assert.equal(stored(wrong), undefined);
  assert.deepEqual(twice.purse, { credits: 6 });
  assert.ok(recruitsOf(higher, state, 99).every((unit) => unit !== "winch" && unit !== "chemist"));
  const { open, locked } = rosterOf(higher, "amber", 99);
  assert.deepEqual([open, locked], [["slinger", "medic", "welder"], []]);
});
