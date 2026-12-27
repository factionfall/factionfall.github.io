import assert from "node:assert/strict";
import { test } from "node:test";
import { findLadder, type LadderSquad, type LadderState, startLadder } from "../../src/core/ladder.ts";
import { ladderBattle } from "../../src/core/ladderBattle.ts";
import { armedUnit } from "../../src/core/ladderGear.ts";
import { grow, growAll, grown, neededBy, openGrowths } from "../../src/core/ladderLevels.ts";
import { merge } from "../../src/core/ladderMerge.ts";
import { offersOf } from "../../src/core/ladderOffers.ts";
import { readLadder } from "../../src/core/ladderRead.ts";
import { unitDef } from "../../src/core/rules.ts";
import type { LadderDef } from "../../src/story/types.ts";
import mini from "../fixtures/stories/mini/story.ts";

const roster = findLadder(mini, "roster") as LadderDef;
const def: LadderDef = {
  ...roster,
  levels: { experience: 10, more: 5, shield: 2, most: 3 },
  merges: [{ role: 0, to: 1, of: [1, 2], from: 1, cost: {} }],
  armies: { ...roster.armies, amber: ["launcher", "slinger", "medic"] },
};
const top = (more: Partial<LadderSquad> = {}): LadderSquad => ({
  ...{ id: "a1", unit: "slinger", experience: 0, ...more },
});
const army = (...squads: readonly LadderSquad[]): LadderState => ({
  ...startLadder(def, { faction: "amber", difficulty: "normal", seed: 1 }),
  squads,
});

test("levels come from experience alone, and each needs more than the one before", () => {
  assert.equal(neededBy(mini, def, top()), 10);
  assert.equal(neededBy(mini, def, top({ level: 2 })), 20);
  assert.equal(neededBy(mini, def, top({ level: 3 })), null);
  assert.deepEqual(grown(mini, def, top({ experience: 9 })), top({ experience: 9 }));
  assert.deepEqual(grown(mini, def, top({ experience: 27 })), top({ experience: 2, level: 2 }));
  assert.deepEqual(grown(mini, def, top({ experience: 99 })), top({ level: 3 }));
  // Whoever still has a rank to go waits for the player
  const welder = top({ unit: "welder", experience: 99 });
  assert.equal(grown(mini, def, welder), welder);
});

test("each level brings one choice, also for whoever has got it before there were any", () => {
  const state = army(top({ level: 2 }), top({ id: "a2" }));
  assert.equal(openGrowths(mini, def, state.squads[0] as LadderSquad), 2);
  assert.equal(offersOf(mini, def, state, 0).rises, 1);
  assert.throws(() => grow(mini, def, state, "a2", "stout"), /cannot train/);
  assert.throws(() => grow(mini, def, state, "a1", "nothing"), /cannot train/);
  assert.throws(() => grow(mini, roster, state, "a1", "stout"), /cannot train/, "a ladder without levels");
  const twice = grow(mini, def, grow(mini, def, state, "a1", "sharp"), "a1", "sharp");
  assert.throws(() => grow(mini, def, twice, "a1", "sharp"), /cannot train/);
  const [slinger, now] = [
    unitDef(mini, "slinger"),
    unitDef(mini, armedUnit(twice, twice.squads[0] as LadderSquad)),
  ];
  assert.deepEqual([now.attack, now.health], [slinger.attack + 2, slinger.health]);
  const { battle } = ladderBattle(mini, def, twice);
  const [first] = battle?.squads.filter(({ side }) => side === "attacker") ?? [];
  assert.deepEqual([first?.unit, first?.shield], ["slinger~sharp~sharp", 4]);
});

test("whoever does not want to choose gets a little of everything", () => {
  const state = growAll(mini, def, army(top({ level: 3 }), top({ id: "a2", level: 2, growths: ["stout"] })));
  assert.deepEqual(
    state.squads.map(({ growths }) => growths),
    [
      ["stout", "sharp", "stout"],
      ["stout", "sharp"],
    ],
  );
  assert.deepEqual(growAll(mini, def, state), state);
});

test("the order of the choices does not make another unit", () => {
  const unit = (...growths: string[]) => armedUnit(army(), top({ growths }));
  assert.equal(unit("stout", "sharp"), unit("sharp", "stout"));
});

test("whoever merges keeps the higher level with what was chosen for it", () => {
  const pair = [
    top({ level: 1, growths: ["stout"] }),
    top({ id: "a2", unit: "medic", level: 2, growths: ["sharp"] }),
  ];
  const [merged] = merge(mini, def, army(...pair), 9, ["a1", "a2"], "launcher").squads;
  const from = [{ unit: "slinger" }, { unit: "medic" }];
  assert.deepEqual(merged, { id: "a1", unit: "launcher", experience: 0, level: 2, growths: ["sharp"], from });
});

test("storage only gives back what is possible", () => {
  const read = (growths: unknown, level = 2) =>
    readLadder(mini, def, { ...army(), squads: [{ ...top({ level }), growths }] })?.squads[0]?.growths;
  assert.deepEqual(read(["stout", "sharp"]), ["stout", "sharp"]);
  assert.deepEqual(read(["stout", "sharp", "stout"]), ["stout", "sharp"]);
  assert.deepEqual(read(["gone", 7, "sharp"]), ["sharp"]);
  for (const wrong of ["stout", null, {}, undefined]) assert.equal(read(wrong), undefined);
});
