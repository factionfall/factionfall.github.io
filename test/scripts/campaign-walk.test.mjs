// Somebody without a plan goes through the map of a campaign: every step that is offered is possible, and whatever comes of it can be
// read from storage again. Battles are not played, only decided.
import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { readPack, storiesRoot } from "../../scripts/lib/stories.mjs";
import {
  chapterOf,
  companyOf,
  hear,
  nowIn,
  readCampaign,
  realmActOf,
  riseTo,
  startCampaign,
  talkNow,
} from "../../src/core/campaign.ts";
import {
  afterChapter,
  afterRaid,
  bandsFor,
  chapterBattle,
  oddsIn,
  raidBattle,
} from "../../src/core/campaignBattle.ts";
import { hexFrom, hexKey, toOffset } from "../../src/core/hex.ts";
import { foesOf, marchTo, reachOf } from "../../src/core/realm/march.ts";
import { endRound } from "../../src/core/realm/round.ts";
import {
  build,
  buildRefusal,
  dismiss,
  found,
  foundRefusal,
  hire,
  hireRefusal,
  hiresOf,
  train,
  trainingFor,
} from "../../src/core/realm/settle.ts";
import { canPay, guardsOf, hostOn, isDue, placeOn } from "../../src/core/realm/state.ts";
import { createRng, seedRng } from "../../src/core/rng.ts";
import { terrainDef } from "../../src/core/rules.ts";

const rules = await readPack(join(storiesRoot, "arena"));
const [def] = rules.campaigns;
const act = realmActOf(def);
const map = act.realm;

/** Everything somebody could press now, as functions. */
function choices(state, pick) {
  const { realm } = state;
  const steps = [];
  const keep = (make) => steps.push(() => ({ ...state, realm: make() }));
  for (const band of realm.bands) {
    const { person } = band;
    for (const key of reachOf(rules, map, realm, band))
      keep(() => marchTo(rules, map, realm, person, hexFrom(key)).state);
    for (const hex of foesOf(map, realm, band)) {
      const visit = hostOn(map, realm, hex)?.visit;
      // More often than one of many ways
      for (let times = 0; times < 6; times++)
        steps.push(() => (visit ? chapter(state, visit, person, pick) : raid(state, person, hex, pick)));
    }
    band.squads.forEach((squad, index) => {
      const training = trainingFor(rules, map, realm, band, squad);
      if (training && canPay(realm.purse, training.price))
        for (const to of training.to) keep(() => train(rules, map, realm, person, index, to));
    });
    if (band.squads.length > 0 && pick(30) === 0)
      keep(() => dismiss(realm, person, pick(band.squads.length)));
    if (!foundRefusal(map, realm, band)) keep(() => found(map, realm, person));
  }
  for (const home of realm.settlements) {
    for (const { id } of map.structures)
      if (!buildRefusal(map, realm, home, id)) keep(() => build(map, realm, home.id, id));
    for (const { unit, price } of hiresOf(map, home))
      if (!hireRefusal(map, realm, home, price)) keep(() => hire(rules, map, realm, home.id, unit));
  }
  return steps;
}

const decided = (game, pick) => {
  const winner = pick(3) > 0 ? "attacker" : "defender";
  const squads = game.battle.squads.map((one) =>
    one.side !== winner || pick(4) === 0 ? { ...one, health: 0 } : { ...one, health: 1 + pick(one.health) },
  );
  return { ...game.battle, winner, squads };
};
function raid(state, person, hex, pick) {
  const { game } = raidBattle(rules, def, state, { person, hex });
  assert.ok(oddsIn(rules, game) >= 0);
  return afterRaid(rules, def, state, { person, hex }, decided(game, pick));
}
function chapter(state, id, person, pick) {
  const before = told(state, id, pick);
  const one = chapterOf(def, id);
  const { game } = chapterBattle(rules, def, before, one, person);
  return afterChapter(rules, def, before, one, decided(game, pick), person);
}
/** Everything that is said now, with any answer. */
function told(state, next, pick) {
  let now = state;
  for (let talk = talkNow(def, now, next); talk; talk = talkNow(def, now, next)) {
    const open = talk.choice?.options.filter((one) => !talk.closed.includes(one));
    now = hear(now, talk, open?.[pick(open.length)]);
  }
  return now;
}

function check(state) {
  const { realm } = state;
  assert.deepEqual(readCampaign(rules, def, JSON.parse(JSON.stringify(state))), state, "read from storage");
  if (!realm) return;
  assert.ok(Object.values(realm.purse).every((amount) => amount >= 0));
  assert.equal(
    new Set(realm.bands.map(({ hex }) => hexKey(hex))).size,
    realm.bands.length,
    "one on each hex",
  );
  if (isDue(map, realm)) return;
  for (const { hex, person } of realm.bands) {
    const place = placeOn(map, hex);
    assert.ok(terrainDef(rules, terrainAt(hex)).moveCost !== null, `${person} stands on firm ground`);
    assert.ok(
      !place || (realm.held.includes(place.id) && !guardsOf(map, realm, place)),
      `${place?.id} is theirs`,
    );
  }
}
const cells = map.map.rows.map((row) => row.split(" "));
const terrainAt = (hex) => map.map.legend[cells[toOffset(hex).row][toOffset(hex).column][0]];

test("whoever wanders through the second act without a plan always gets further, and nothing is lost on the way", () => {
  for (let seed = 1; seed <= 12; seed++) {
    const rng = createRng(seedRng(seed, "walk"));
    const pick = (many) => rng.int(many);
    let state = startCampaign(def, { difficulty: "normal", seed });
    let battles = 0;
    for (let steps = 0; steps < 4000; steps++) {
      const now = nowIn(def, state);
      state = told(state, null, pick);
      if (!now) break;
      for (const { person, rises } of companyOf(rules, def, state))
        if (rises.length > 0) state = riseTo(rules, def, state, person.id, rises[pick(rises.length)]);
      if (now.act === act.id && !isDue(map, state.realm)) {
        const open = pick(8) === 0 ? [] : choices(state, pick);
        state =
          open.length > 0
            ? open[pick(open.length)]()
            : { ...state, realm: endRound(rules, map, state.realm).state };
      } else {
        const [first] = now.open;
        const who = first.band ? bandsFor(rules, def, state) : [];
        state = chapter(state, first.id, who[pick(Math.max(1, who.length))]?.person, pick);
        battles++;
      }
      check(state);
    }
    assert.equal(nowIn(def, state), null, `seed ${seed}: the end is reached after ${battles} battles`);
  }
});
