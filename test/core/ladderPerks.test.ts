import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dismiss,
  findLadder,
  type LadderSquad,
  type LadderState,
  startLadder,
} from "../../src/core/ladder.ts";
import { ladderBattle } from "../../src/core/ladderBattle.ts";
import { armedUnit } from "../../src/core/ladderGear.ts";
import { merge } from "../../src/core/ladderMerge.ts";
import { offersOf } from "../../src/core/ladderOffers.ts";
import { learn, perksOf } from "../../src/core/ladderPerks.ts";
import { readLadder } from "../../src/core/ladderRead.ts";
import { itemOf, kindOf, unitDef } from "../../src/core/rules.ts";
import type { LadderDef } from "../../src/story/types.ts";
import mini from "../fixtures/stories/mini/story.ts";

const roster = findLadder(mini, "roster") as LadderDef;
const def: LadderDef = {
  ...roster,
  refund: 50,
  levels: { experience: 10, more: 0, shield: 2, most: 3 },
  perks: { level: 2, most: 2 },
  merges: [{ role: 0, to: 1, of: [1, 2], from: 1, cost: { credits: 9 } }],
  armies: { ...roster.armies, amber: ["launcher", "slinger", "medic"] },
};
const army = (squad: Partial<LadderSquad> = {}, parts = 9): LadderState => ({
  ...startLadder(def, { faction: "amber", difficulty: "normal", seed: 1 }),
  purse: { credits: 30, parts },
  squads: [
    { id: "a1", unit: "slinger", experience: 0, level: 2, ...squad },
    { id: "a2", unit: "medic", experience: 0 },
  ],
});
const openTo = (state: LadderState): string[] =>
  perksOf(mini, def, state.squads[0] as LadderSquad).flatMap(({ perks }) =>
    perks.filter(({ open }) => open).map(({ perk }) => perk.id),
  );

test("talents are learned from a level on, one after the other in each branch, up to a limit", () => {
  assert.deepEqual(openTo(army({ level: 1 })), []);
  assert.deepEqual(perksOf(mini, roster, army().squads[0] as LadderSquad), [], "the ladder has to want it");
  assert.deepEqual(openTo(army()), ["grit", "wound-up"]);
  assert.throws(() => learn(mini, def, army(), "a1", "guarded"), /cannot learn/);
  assert.throws(() => learn(mini, def, army({}, 0), "a1", "grit"), /Too little/);
  const one = learn(mini, def, army(), "a1", "grit");
  assert.equal(one.purse.parts, 8);
  assert.deepEqual(openTo(one), ["guarded", "wound-up"]);
  assert.throws(() => learn(mini, def, one, "a1", "grit"), /cannot learn/);
  const two = learn(mini, def, one, "a1", "guarded");
  assert.deepEqual([two.squads[0]?.perks, two.purse.parts, openTo(two)], [["grit", "guarded"], 6, []]);
});

test("whoever can still rise learns nothing yet", () => {
  const rising = mini.units.find(({ evolves }) => evolves);
  assert.ok(rising);
  assert.deepEqual(perksOf(mini, def, { id: "a1", unit: rising.id, experience: 0, level: 3 }), []);
});

test("what was learned counts in battle, together with what is carried", () => {
  const state = { ...army({ perks: ["grit", "guarded"] }), gear: { clamp: "a1" } };
  const { battle } = ladderBattle(mini, def, state);
  const [first] = battle?.squads.filter(({ side }) => side === "attacker") ?? [];
  assert.ok(first);
  assert.deepEqual([kindOf(first.unit), itemOf(first.unit)], ["slinger", "clamp"]);
  const [plain, now] = [unitDef(mini, "slinger"), unitDef(mini, first.unit)];
  assert.deepEqual([now.health, now.attack], [plain.health + 5, plain.attack + 2]);
  assert.deepEqual(
    now.abilities?.map(({ use }) => use),
    [...(plain.abilities ?? []).map(({ use }) => use), "ward", "pull"],
  );
  assert.throws(() => unitDef(mini, "slinger~nothing"), /Unknown perk/);
});

test("whoever has a gift already gets better at it", () => {
  const [slinger] = mini.units.filter(({ id }) => id === "slinger");
  assert.ok(slinger);
  const ward = { use: "ward", range: 1, hits: 3, reload: 2 } as const;
  const gifted = { ...slinger, abilities: [ward], charge: { turns: 3, percent: 200 } };
  const rules = { ...mini, units: [gifted] };
  const unit = armedUnit(army(), { id: "a1", unit: "slinger", perks: ["guarded", "wound-up"] });
  assert.deepEqual(unitDef(rules, unit).abilities, [{ ...ward, reload: 1 }]);
  assert.deepEqual(unitDef(rules, unit).charge, { turns: 3, percent: 250 });
  assert.deepEqual(unitDef(mini, "slinger~wound-up").charge, { turns: 2, percent: 50 });
  // Never less than no pause at all
  const quick = { ...mini, units: [{ ...slinger, abilities: [{ ...ward, reload: 1 }] }] };
  assert.deepEqual(unitDef(quick, "slinger~guarded").abilities, [{ use: "ward", range: 1, hits: 3 }]);
});

test("points are never lost: they come back when somebody leaves or merges", () => {
  const state = army({ perks: ["grit", "guarded"] }, 0);
  assert.equal(dismiss(mini, def, state, "a1").purse.parts, 3);
  const merged = merge(mini, def, state, 9, ["a1", "a2"], "launcher");
  assert.equal(merged.purse.parts, 3);
  assert.equal(merged.squads[0]?.perks, undefined);
  assert.equal(merged.squads[0]?.level, 2);
});

test("the camp says where something can be learned, and storage only gives back what is possible", () => {
  assert.equal(offersOf(mini, def, army(), 0).rises, 1);
  // Nothing is left to choose for its levels either
  assert.equal(offersOf(mini, def, army({ growths: ["stout", "sharp"] }, 0), 0).rises, 0);
  const read = (perks: unknown) =>
    readLadder(mini, def, { ...army(), squads: [{ ...army().squads[0], perks }] })?.squads[0]?.perks;
  assert.deepEqual(read(["grit", "guarded"]), ["grit", "guarded"]);
  assert.deepEqual(read(["guarded", "grit"]), ["grit"]);
  assert.deepEqual(read(["grit", "guarded", "wound-up"]), ["grit", "guarded"]);
  for (const wrong of [["nothing", 7, null], "grit", {}, undefined]) assert.equal(read(wrong), undefined);
});
