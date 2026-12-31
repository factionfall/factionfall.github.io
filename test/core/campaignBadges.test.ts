import assert from "node:assert/strict";
import { test } from "node:test";
import { type CampaignState, realmActOf, startCampaign, withRealm } from "../../src/core/campaign.ts";
import { newCampaignBadges } from "../../src/core/campaignBadges.ts";
import arena from "../../stories/arena/story.ts";

const def = arena.campaigns?.[0] ?? assert.fail();
const start = startCampaign(def, { difficulty: "normal", seed: 1 });
const chapters = (count: number) =>
  def.acts.slice(0, count).flatMap((act) => act.chapters.map(({ id }) => id));
const won = (state: CampaignState, has = {}) => newCampaignBadges(def, has, state).map(({ id }) => id);

test("an act brings its badge as soon as the next one begins, and only once", () => {
  assert.deepEqual(won(start), []);
  const first = withRealm(arena, def, { ...start, done: chapters(1) });
  assert.deepEqual(won(first), ["first-page"]);
  assert.deepEqual(won(first, { "first-page": 1 }), []);
});

test("settlements count while they are held", () => {
  const { realm: map, ...state } = withRealm(arena, def, { ...start, done: chapters(1) });
  const realm = map ?? assert.fail();
  const one = realm.settlements[0] ?? assert.fail();
  const holding = (count: number) => ({
    ...state,
    realm: { ...realm, settlements: Array.from({ length: count }, () => one) },
  });
  assert.ok(realmActOf(def));
  assert.ok(!won(holding(4)).includes("landlady"));
  assert.ok(won(holding(5)).includes("landlady"));
});

test("each ending has a badge of its own, and a hard one for the level it was played at", () => {
  const over = { ...start, done: chapters(3), choices: { "last-clause": "seventh" } };
  const all = ["first-page", "not-one-bucket", "ending-seventh"];
  assert.deepEqual(won(over), all);
  assert.deepEqual(won({ ...over, difficulty: "hardest" }), [...all, "small-print-read"]);
  assert.ok(!won({ ...over, choices: {} }).some((id) => id.startsWith("ending")), "nothing is decided yet");
});
