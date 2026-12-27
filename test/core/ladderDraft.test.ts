// Armies chosen in turn (GAME_DESIGN §6). Of `mini`: a welder costs 8 credits.
import assert from "node:assert/strict";
import { test } from "node:test";
import { findLadder } from "../../src/core/ladder.ts";
import { fits } from "../../src/core/ladderCustom.ts";
import { type Draft, likely, openSlots, seatOf, startDraft, take } from "../../src/core/ladderDraft.ts";
import { freeBattle } from "../../src/core/ladderFree.ts";
import { createRng, seedRng } from "../../src/core/rng.ts";
import type { LadderDef, StoryPack } from "../../src/story/types.ts";
import story from "../fixtures/stories/mini/story.ts";

const mini: StoryPack = {
  ...story,
  units: (story as StoryPack).units.map((unit) => ({ ...unit, cost: { credits: unit.cost?.credits ?? 6 } })),
};
const def: LadderDef = {
  ...(findLadder(mini, "roster") as LadderDef),
  ...{ limit: 4, custom: { id: "own-army", budget: { credits: 40 }, squads: [{ role: 0, rank: 1 }] } },
};
const welder = { role: 0, rank: 1 };
const start = startDraft("amber", "violet");

test("first one, then always two in a row", () => {
  let draft: Draft = start;
  const seats = [];
  for (let seat = seatOf(mini, def, draft); seat !== null; seat = seatOf(mini, def, draft)) {
    seats.push(seat);
    draft = take(mini, def, draft, welder);
  }
  assert.deepEqual(seats, [0, 1, 1, 0, 0, 1, 1, 0]);
  assert.deepEqual(draft.armies, [Array(4).fill(welder), Array(4).fill(welder)]);
});

test("whoever has enough leaves the rest to the other one, but somebody has to fight", () => {
  assert.equal(take(mini, def, start, null), start);
  const one = take(mini, def, start, welder);
  const two = take(mini, def, one, welder);
  const enough = take(mini, def, two, null);
  assert.deepEqual(enough.done, [false, true]);
  assert.equal(seatOf(mini, def, enough), 0);
  assert.equal(seatOf(mini, def, take(mini, def, enough, null)), null);
});

test("nobody takes more than they can pay for", () => {
  const poor = { ...def, custom: { id: "own-army", budget: { credits: 10 }, squads: [] } };
  assert.equal(take(mini, poor, start, { role: 0, rank: 9 }), start);
  const one = take(mini, poor, start, welder);
  assert.deepEqual(openSlots(mini, poor, one, 0), []);
  assert.equal(seatOf(mini, poor, take(mini, poor, one, welder)), null);
});

test("the AI spends what it has, and both armies meet in the battle", () => {
  for (let seed = 0; seed < 20; seed++) {
    const rng = createRng(seedRng(seed, "draft"));
    let draft: Draft = start;
    for (let seat = seatOf(mini, def, draft); seat !== null; seat = seatOf(mini, def, draft))
      draft = take(mini, def, draft, likely(mini, def, draft, seat, rng));
    const [army, rivals] = draft.armies;
    assert.ok(army.length >= 3 && fits(mini, def, "amber", army));
    assert.ok(rivals.length >= 3 && fits(mini, def, "violet", rivals));
    const choice = {
      own: "amber",
      other: "violet",
      place: "hangar",
      size: "own-army",
      opponent: "human",
    } as const;
    const { battle } = freeBattle(mini, def, { ...choice, army, rivals }, seed);
    assert.equal(battle?.squads.filter(({ side }) => side === "defender").length, rivals.length);
  }
});
