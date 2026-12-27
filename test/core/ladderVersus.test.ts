// Battles between two devices (GAME_DESIGN §4.8). `mini` has "pair", and here also an army of one's own.
import assert from "node:assert/strict";
import { test } from "node:test";
import { findLadder } from "../../src/core/ladder.ts";
import { readParty, readTerms, type Terms, versusBattle } from "../../src/core/ladderVersus.ts";
import type { LadderDef, StoryPack } from "../../src/story/types.ts";
import story from "../fixtures/stories/mini/story.ts";

// With a price for everybody, or an army could be endless
const mini: StoryPack = {
  ...story,
  units: (story as StoryPack).units.map((unit) => ({ ...unit, cost: { credits: unit.cost?.credits ?? 6 } })),
};

const custom = { id: "own-army", budget: { credits: 30 }, squads: [{ role: 0, rank: 1 }] };
const def: LadderDef = { ...(findLadder(mini, "roster") as LadderDef), custom };
const terms: Terms = { place: "hangar", size: "pair" };
const parties = [{ faction: "violet" }, { faction: "amber" }] as const;

test("each side brings its own units, and people play both", () => {
  const { battle, controllers } = versusBattle(mini, def, terms, parties, 1);
  const units = (side: string) => battle?.squads.filter((one) => one.side === side).map(({ unit }) => unit);
  assert.deepEqual(units("attacker"), ["medic", "slinger"]);
  assert.deepEqual(units("defender"), ["welder", "slinger"]);
  assert.deepEqual(controllers, { violet: "human", amber: "human" });
});

test("the same seed is the same battle, another one is not", () => {
  const drawn = (seed: number) => JSON.stringify(versusBattle(mini, def, terms, parties, seed));
  assert.equal(drawn(1), drawn(1));
  assert.notEqual(drawn(1), drawn(2));
});

test("nobody fights their own faction", () => {
  assert.throws(() => versusBattle(mini, def, terms, [parties[0], parties[0]], 1));
});

test("terms from elsewhere are taken as they are or not at all", () => {
  assert.deepEqual(readTerms(mini, def, { ...terms, more: 1 }), terms);
  for (const broken of [
    null,
    "hangar",
    { ...terms, place: "moon" },
    { ...terms, size: "" },
    { ...terms, law: "none" },
  ])
    assert.equal(readTerms(mini, def, broken), null);
});

test("an army from elsewhere must fit the terms", () => {
  assert.deepEqual(readParty(mini, def, terms, { faction: "violet", army: "ignored" }), {
    faction: "violet",
  });
  assert.equal(readParty(mini, def, terms, { faction: "toString" }), null);
  assert.equal(readParty(mini, def, terms, { faction: "violet", order: "unheard of" }), null);
  const own = { place: "hangar", size: custom.id };
  assert.ok(readParty(mini, def, own, { faction: "violet", army: custom.squads })?.army);
  const horde = Array.from({ length: 99 }, () => ({ role: 0, rank: 1 }));
  for (const army of [undefined, [], horde, [{ role: 0, rank: 99 }]])
    assert.equal(readParty(mini, def, own, { faction: "violet", army }), null);
});
