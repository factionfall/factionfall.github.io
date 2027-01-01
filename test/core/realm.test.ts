// Raising armies (GAME_DESIGN §6): the voyage of `mini` with a second act on a map. Two factions, one home, one place to win over.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { BattleState } from "../../src/core/battle/state.ts";
import {
  type CampaignState,
  chapterOf,
  nowIn,
  readCampaign,
  realmActOf,
  startCampaign,
  talkNow,
  withRealm,
} from "../../src/core/campaign.ts";
import {
  afterChapter,
  afterRaid,
  bandsFor,
  chapterBattle,
  raidBattle,
} from "../../src/core/campaignBattle.ts";
import { fromOffset, hexKey } from "../../src/core/hex.ts";
import { foesOf, marchTo, nearestTo, reachOf, routeTo } from "../../src/core/realm/march.ts";
import { endRound } from "../../src/core/realm/round.ts";
import {
  build,
  buildRefusal,
  canRise,
  chancesOf,
  found,
  foundRefusal,
  hire,
  hireRefusal,
  hiresOf,
  train,
  trainingFor,
} from "../../src/core/realm/settle.ts";
import { readRealm } from "../../src/core/realm/start.ts";
import {
  bandOf,
  hostOn,
  incomeOf,
  isDue,
  landOf,
  ownerOf,
  type RealmState,
  settlementOn,
} from "../../src/core/realm/state.ts";
import type { CampaignDef, ChapterDef } from "../../src/story/campaign.ts";
import type { RealmDef } from "../../src/story/realm.ts";
import mini from "../fixtures/stories/mini/story.ts";

const voyage = mini.campaigns[0] ?? assert.fail();
const guards = { faction: "violet", map: "hangar", units: ["slinger"] };
const map: RealmDef = {
  ...{ rounds: 4, columns: ["storm"], sight: 1, march: 3, most: 3 },
  map: { legend: { d: "deck", b: "bulkhead" }, rows: ["d0 d0 d0 d0 d0", "d0 b0 d0 d0 d0", "d0 d0 d0 d0 d0"] },
  rest: { home: 50, field: 0 },
  purse: { credits: 10, parts: 6 },
  bands: [{ person: "ada", units: ["welder"] }],
  people: { amber: "welder", violet: "slinger" },
  settlements: [
    { id: "home", faction: "amber", column: 0, row: 0, slots: 2, built: [] },
    {
      ...{ id: "guest", faction: "violet", column: 4, row: 0, slots: 1, built: [], visit: "call" },
      band: { person: "ben", units: ["slinger"] },
    },
  ],
  places: [
    { id: "yard", look: "sawmill", column: 1, row: 0, income: { parts: 2 } },
    { id: "pit", look: "mine", column: 0, row: 2, income: { credits: 3 }, guards },
  ],
  structures: [
    {
      ...{ id: "hall", cost: { credits: 4 }, rounds: 1, price: { parts: 1 } },
      hires: { amber: ["welder"], violet: ["slinger"] },
    },
    { id: "school", cost: { credits: 2 }, rounds: 2, trains: [{ parts: 2 }] },
    { id: "wall", cost: { credits: 1 }, rounds: 1, wards: true },
  ],
  founding: { cost: { parts: 2 }, slots: 1, apart: 2 },
  raids: [{ round: 3, place: "yard", guards }],
};
const battle = (faction: string): ChapterDef["battle"] => ({
  map: "hangar",
  attacker: { faction: "strays", squads: [{ unit: "medic", column: 0, row: 2, who: "ada" }] },
  defender: {
    faction,
    squads: [
      { unit: "welder", column: 4, row: 1 },
      { unit: "slinger", column: 4, row: 3 },
    ],
  },
});
const def: CampaignDef = {
  ...voyage,
  acts: [
    {
      id: "camp",
      realm: map,
      before: { lines: [{ who: null }] },
      turn: { after: 1, talk: { lines: [{ who: null }] }, tallies: true },
      chapters: [
        { id: "call", band: true, battle: battle("violet") },
        { id: "storm", band: true, battle: battle("amber") },
      ],
    },
    { id: "after", chapters: [{ id: "last", band: true, battle: battle("violet") }] },
  ],
};
const begun = withRealm(mini, def, startCampaign(def, { difficulty: "normal", seed: 3 }));
const realm = begun.realm ?? assert.fail();
const at = fromOffset;
const chapter = (id: string) => chapterOf(def, id) ?? assert.fail();
const withMap = (state: CampaignState, next: RealmState): CampaignState => ({ ...state, realm: next });
const later = (state: RealmState, rounds: number): RealmState =>
  rounds === 0 ? state : later(endRound(mini, map, state).state, rounds - 1);
const over = (state: BattleState | null, won: boolean, fallen: readonly string[] = []): BattleState => {
  assert.ok(state);
  const squads = state.squads.map((one) => (fallen.includes(one.id) ? { ...one, health: 0 } : one));
  return { ...state, squads, winner: won ? "attacker" : "defender" };
};

test("an army goes as far as it can see, and takes what nobody guards", () => {
  const ada = bandOf(realm, "ada") ?? assert.fail();
  const reach = reachOf(mini, map, realm, ada);
  assert.ok(reach.has(hexKey(at(1, 0))));
  assert.ok(!reach.has(hexKey(at(2, 0))), "nobody has seen that yet");
  const { state, found: gain } = marchTo(mini, map, realm, "ada", at(1, 0));
  assert.equal(gain?.place, "yard");
  assert.deepEqual(incomeOf(map, state), { credits: 0, parts: 2 });
  assert.ok(state.explored.includes(hexKey(at(2, 0))));
  assert.throws(() => marchTo(mini, map, state, "ada", at(4, 0)));
});

test("structures cost something, take their time and need room", () => {
  const home = realm.settlements[0] ?? assert.fail();
  const site = build(map, realm, "home", "hall");
  assert.equal(site.purse.credits, 6);
  assert.equal(buildRefusal(map, site, site.settlements[0] ?? home, "school"), "busy");
  const { state, news } = endRound(mini, map, site);
  assert.ok(news.some((one) => one.type === "built" && one.structure === "hall"));
  const full = later(build(map, state, "home", "wall"), 1).settlements[0] ?? home;
  assert.equal(buildRefusal(map, realm, full, "school"), "full");
  assert.equal(buildRefusal(map, { ...realm, purse: {} }, home, "hall"), "poor");
  assert.throws(() => build(map, state, "home", "hall"));
});

test("a settlement sends only its own people, as many as there is room for, to an army of theirs", () => {
  const built = later(build(map, realm, "home", "hall"), 1);
  const home = built.settlements[0] ?? assert.fail();
  assert.deepEqual(
    hiresOf(map, home).map(({ unit }) => unit),
    ["welder"],
  );
  const hired = hire(mini, map, built, "home", "welder");
  assert.equal(bandOf(hired, "ada")?.squads.length, 2);
  assert.equal(hireRefusal(map, hired, home, {}), "bandFull");
  const roomy: RealmDef = { ...map, most: 9 };
  const twice = hire(mini, roomy, hire(mini, roomy, built, "home", "welder"), "home", "welder");
  assert.equal(bandOf(twice, "ada")?.squads.length, 3, "two in the same round");
  assert.equal(hireRefusal(roomy, { ...twice, purse: {} }, home, { parts: 1 }), "poor");
  assert.throws(() => hire(mini, map, built, "home", "slinger"));
  const away = marchTo(mini, map, built, "ada", at(1, 0)).state;
  assert.equal(hireRefusal(map, away, home, {}), "noBand");
});

test("squads rise wherever they are, as soon as somebody teaches them anywhere", () => {
  const taught = later(build(map, realm, "home", "school"), 2);
  const ada = bandOf(taught, "ada") ?? assert.fail();
  const squad = ada.squads[0] ?? assert.fail();
  const training = trainingFor(mini, map, taught, squad) ?? assert.fail();
  const to = training.to[0] ?? assert.fail();
  const risen = train(mini, map, taught, "ada", 0, to);
  assert.equal(bandOf(risen, "ada")?.squads[0]?.unit, to);
  assert.equal(risen.purse.parts, (taught.purse.parts ?? 0) - 2);
  assert.equal(trainingFor(mini, map, realm, squad), null);
  const away = marchTo(mini, map, taught, "ada", at(1, 0)).state;
  const there = bandOf(away, "ada") ?? assert.fail();
  assert.deepEqual(trainingFor(mini, map, away, squad), training, "nobody has to walk back");
  assert.equal(bandOf(train(mini, map, away, "ada", 0, to), "ada")?.squads[0]?.unit, to);
  assert.equal(canRise(mini, map, away, there), true);
  assert.equal(canRise(mini, map, { ...away, purse: {} }, there), false, "nobody can pay");
});

test("between two teachers the cheaper one teaches", () => {
  const dear: RealmDef = {
    ...map,
    structures: [...map.structures, { id: "academy", cost: {}, rounds: 1, trains: [{ parts: 5 }] }],
  };
  const settlements = realm.settlements.map((one) => ({ ...one, built: ["academy", "school"] }));
  const squad = bandOf(realm, "ada")?.squads[0] ?? assert.fail();
  assert.deepEqual(trainingFor(mini, dear, { ...realm, settlements }, squad)?.price, { parts: 2 });
});

test("whoever has won often enough rises for nothing and anywhere, and begins to count anew", () => {
  const proud: RealmDef = { ...map, proven: 2 };
  const near = marchTo(mini, map, realm, "ada", at(0, 1)).state;
  const raid = { person: "ada", hex: at(0, 2) };
  const { game } = raidBattle(mini, def, withMap(begun, near), raid);
  const after = (state: RealmState, won: boolean, fallen: readonly string[] = []) =>
    afterRaid(mini, def, withMap(begun, state), raid, over(game.battle, won, fallen)).realm ?? assert.fail();
  const ada = (state: RealmState) => bandOf(state, "ada") ?? assert.fail();
  const first = (state: RealmState) => ada(state).squads[0] ?? assert.fail();
  const once = after(near, true, ["a2"]);
  assert.equal(first(once).wins, 1, "also for whoever fell in a victory");
  assert.equal(trainingFor(mini, proud, once, first(once)), null);
  const twice = { ...once, bands: [{ ...ada(once), squads: [{ ...first(once), wins: 2 }] }] };
  assert.equal(trainingFor(mini, map, twice, first(twice)), null, "not on every map");
  const training = trainingFor(mini, proud, twice, first(twice)) ?? assert.fail();
  assert.deepEqual(training.price, {});
  const risen = train(mini, proud, twice, "ada", 0, training.to[0] ?? "");
  assert.equal(first(risen).wins, undefined);
  assert.deepEqual(risen.purse, twice.purse);
  assert.deepEqual(readRealm(mini, map, { ada: "amber", ben: "violet" }, twice), twice);
  // Whoever has risen comes back even from a defeat
  const back = { ...risen, held: [], bands: [{ ...ada(risen), hex: at(0, 1) }] };
  const fought = raidBattle(mini, def, withMap(begun, back), raid).game.battle;
  const lost = afterRaid(mini, def, withMap(begun, back), raid, over(fought, false, ["a1", "a2"])).realm;
  assert.equal(bandOf(lost ?? realm, "ada")?.squads.length, 1);
});

test("a new settlement keeps its distance and belongs to the people of the army", () => {
  const near = marchTo(mini, map, realm, "ada", at(0, 1)).state;
  assert.equal(foundRefusal(map, near, bandOf(near, "ada") ?? assert.fail()), "tooNear");
  const seen = { ...realm, explored: Array.from({ length: 5 }, (_, column) => hexKey(at(column, 0))) };
  const far = marchTo(mini, map, seen, "ada", at(2, 0)).state;
  const state = found(map, far, "ada");
  assert.equal(state.settlements[1]?.faction, "amber");
  assert.equal(state.purse.parts, 4);
  assert.equal(bandOf(state, "ada")?.moves, 0);
});

test("guards have to be beaten, and only the fallen of a defeat are lost, every second of them", () => {
  const near = marchTo(mini, map, realm, "ada", at(0, 1)).state;
  const ada = bandOf(near, "ada") ?? assert.fail();
  assert.deepEqual(foesOf(map, near, ada).map(hexKey), [hexKey(at(0, 2))]);
  const state = withMap(begun, near);
  const raid = { person: "ada", hex: at(0, 2) };
  const { game } = raidBattle(mini, def, state, raid);
  assert.deepEqual(game.controllers, { amber: "human", violet: "ai" });
  const won = afterRaid(mini, def, state, raid, over(game.battle, true, ["a1", "a2", "d1"])).realm;
  assert.ok(won?.held.includes("pit"));
  const left = bandOf(won ?? realm, "ada");
  assert.deepEqual(left?.hex, at(0, 2));
  assert.equal(left?.health, 34, "whoever leads gets up again");
  assert.equal(left?.squads.length, 1);
  const lost = afterRaid(mini, def, state, raid, over(game.battle, false, ["a1", "a2"]));
  assert.deepEqual(bandOf(lost.realm ?? realm, "ada")?.hex, at(0, 0), "back at home");
  assert.equal(bandOf(lost.realm ?? realm, "ada")?.squads.length, 0);
  assert.equal(lost.lost, 1);
});

test("whoever is won over opens a settlement and brings an army of their own people", () => {
  const { game, called } = chapterBattle(mini, def, begun, chapter("call"), "ada");
  const own = game.battle?.squads.filter(({ side }) => side === "attacker") ?? [];
  assert.deepEqual(
    own.map(({ unit }) => unit),
    ["welder", "welder"],
    "nobody of the company and nobody of another people",
  );
  assert.equal(called.get("a1"), "ada");
  const state = afterChapter(mini, def, begun, chapter("call"), over(game.battle, true, ["d1", "d2"]), "ada");
  assert.deepEqual(
    state.realm?.bands.map(({ person, faction }) => [person, faction]),
    [
      ["ada", "amber"],
      ["ben", "violet"],
    ],
  );
  assert.equal(state.realm?.settlements.length, 2);
  assert.equal(talkNow(def, state)?.id, "camp.turn");
  // Against its own people an army wears the colours of the campaign
  assert.equal(
    chapterBattle(mini, def, begun, chapter("storm"), "ada").game.battle?.sides.attacker,
    "strays",
  );
});

test("the enemy takes a place back unless somebody is near", () => {
  const taken = marchTo(mini, map, realm, "ada", at(1, 0)).state;
  const near = endRound(mini, map, later(taken, 1));
  assert.deepEqual(near.news.at(-1), { type: "raid", place: "yard", held: true });
  const alone = { ...taken, bands: taken.bands.map((band) => ({ ...band, hex: at(4, 2) })) };
  const gone = endRound(mini, map, later(alone, 1)).state;
  assert.deepEqual(gone.raided, ["yard"]);
  assert.equal(incomeOf(map, gone).parts, 0);
});

test("after the last round the enemy is there, and a defeat is only another go", () => {
  assert.deepEqual(
    nowIn(def, begun)?.open.map(({ id }) => id),
    ["call"],
  );
  const due = withMap(begun, later(realm, 4));
  assert.ok(isDue(map, due.realm ?? realm));
  assert.deepEqual(
    nowIn(def, due)?.open.map(({ id }) => id),
    ["storm"],
  );
  assert.throws(() => endRound(mini, map, due.realm ?? realm));
  assert.equal(bandsFor(mini, def, due)[0]?.squads.length, 2, "filled up as far as an army may be");
  const { game } = chapterBattle(mini, def, due, chapter("storm"), "ada");
  const lost = afterChapter(mini, def, due, chapter("storm"), over(game.battle, false, ["a1", "a2"]), "ada");
  assert.deepEqual(lost.realm, due.realm);
  const won = afterChapter(mini, def, due, chapter("storm"), over(game.battle, true, ["a2"]), "ada");
  assert.equal(nowIn(def, won)?.act, "after");
  assert.equal(won.realm?.bands[0]?.health, 100);
});

test("a wall keeps one of every column away", () => {
  const foes = (state: CampaignState) =>
    chapterBattle(mini, def, state, chapter("storm"), "ada").game.battle?.squads.filter(
      ({ side }) => side === "defender",
    ).length;
  const due = later(realm, 4);
  const walled = { ...due, settlements: due.settlements.map((one) => ({ ...one, built: ["wall"] })) };
  assert.equal(foes(withMap(begun, due)), 2);
  assert.equal(foes(withMap(begun, walled)), 1);
});

test("a stored map comes back, and without one the visits are made anew", () => {
  const stored = (more: object) => readCampaign(mini, def, JSON.parse(JSON.stringify({ ...begun, ...more })));
  assert.deepEqual(stored({}), begun);
  const old = { done: ["call"], heard: ["camp.before", "camp.turn"], tally: 9, realm: null };
  assert.deepEqual(stored(old), begun);
  assert.deepEqual(stored({ realm: { ...realm, bands: [] } }), begun);
  const past = stored({ done: ["call", "storm"], realm: undefined });
  assert.equal(nowIn(def, past ?? begun)?.act, "after");
  assert.equal(bandsFor(mini, def, past ?? begun)[0]?.squads.length, 2);
  assert.equal(realmActOf(def)?.id, "camp");
});

test("along a road a step costs half, over whatever ground, and only from one hex of it to the next", () => {
  const roads = {
    like: "deck",
    ways: [
      [
        [0, 0],
        [0, 1],
        [1, 1],
        [2, 1],
      ],
    ],
  } as const;
  const paved: RealmDef = { ...map, roads };
  const seen = { ...realm, explored: [...landOf(map).keys()] };
  const ada = bandOf(seen, "ada") ?? assert.fail();
  assert.equal(routeTo(mini, paved, seen, ada, at(2, 1))?.cost, 3);
  const { state } = marchTo(mini, paved, seen, "ada", at(2, 1));
  const after = bandOf(state, "ada") ?? assert.fail();
  assert.deepEqual([after.moves, after.half], [1, true]);
  // Half a step is enough for the road, for nothing else, and for an attack
  const tired = { ...after, moves: 0, half: true };
  const last = { ...state, bands: [tired] };
  assert.deepEqual([...reachOf(mini, paved, last, tired)], [hexKey(at(1, 1))]);
  assert.equal(foesOf(paved, last, { ...tired, hex: at(1, 2) }).length, 1);
  assert.deepEqual(bandOf(endRound(mini, paved, last).state, "ada")?.half, false);
  // As it is kept, and as older versions have kept it
  const leaders = { ada: "amber", ben: "violet" };
  assert.deepEqual(readRealm(mini, paved, leaders, JSON.parse(JSON.stringify(state))), state);
  const { owners: _, ...old } = realm;
  assert.deepEqual(readRealm(mini, paved, leaders, old), realm);
  // Until 1.28.0 a settlement kept whether it had sent somebody in this round: it can send more now
  const sent = { ...realm, settlements: realm.settlements.map((one) => ({ ...one, hired: true })) };
  const read = readRealm(mini, paved, leaders, sent) ?? assert.fail();
  const open = later(build(map, read, "home", "hall"), 1);
  assert.equal(hireRefusal(map, open, open.settlements[0] ?? assert.fail(), { parts: 1 }), null);
});

test("a place stands in the colours of whoever took it", () => {
  const taken = marchTo(mini, map, realm, "ada", at(1, 0)).state;
  assert.equal(ownerOf(taken, "yard"), "amber");
  const { owners: _, ...old } = taken;
  assert.equal(ownerOf(old, "yard"), "amber");
  assert.equal(ownerOf({ ...taken, owners: { yard: "violet" } }, "yard"), "violet");
});

test("a settlement says what can still be done there in this round", () => {
  const home = (state: RealmState) => state.settlements[0] ?? assert.fail();
  const chances = (state: RealmState) => chancesOf(map, state, home(state));
  assert.deepEqual(chances(realm), ["build"]);
  assert.deepEqual(chances({ ...realm, purse: { credits: 0, parts: 0 } }), []);
  const built = build(map, realm, "home", "hall");
  assert.deepEqual(chances(built), []);
  const stands = later(built, 1);
  assert.deepEqual(chances(stands), ["build", "hire"]);
  assert.deepEqual(chances(hire(mini, map, stands, "home", "welder")), ["build"], "the army is full");
});

test("towards guards an army comes as near as it can and saves its steps", () => {
  const seen = { ...realm, explored: [...landOf(map).keys()] };
  const ada = bandOf(seen, "ada") ?? assert.fail();
  const near = nearestTo(mini, map, seen, ada, at(4, 0)) ?? assert.fail();
  assert.deepEqual(near, at(3, 0));
  const there = marchTo(mini, map, seen, "ada", near).state;
  assert.equal(nearestTo(mini, map, there, bandOf(there, "ada") ?? ada, at(4, 0)), null);
});

const troubled: RealmDef = {
  ...map,
  settlements: [
    ...map.settlements,
    { id: "hamlet", faction: "amber", column: 3, row: 0, slots: 1, built: [], errand: "camp" },
  ],
  places: [...map.places, { id: "camp", look: "camp", column: 2, row: 2, gain: { parts: 5 }, guards }],
};
const [first, ...rest] = def.acts;
const errands: CampaignDef = { ...def, acts: [{ ...(first ?? assert.fail()), realm: troubled }, ...rest] };
const asked = withRealm(mini, errands, startCampaign(errands, { difficulty: "normal", seed: 3 }));

test("a village with an errand cannot be fought or entered, and says where the camp is", () => {
  const now = asked.realm ?? assert.fail();
  assert.equal(now.settlements.length, 1);
  const halfway = marchTo(mini, troubled, now, "ada", at(1, 0)).state;
  const { state } = marchTo(mini, troubled, halfway, "ada", at(2, 0));
  assert.ok(hostOn(troubled, state, at(3, 0)));
  assert.ok(state.explored.includes(hexKey(at(2, 2))), "the camp is known, though it is out of sight");
  const ada = bandOf(state, "ada") ?? assert.fail();
  assert.deepEqual(foesOf(troubled, state, ada), []);
  assert.ok(!reachOf(mini, troubled, state, ada).has(hexKey(at(3, 0))));
});

test("whoever beats the bandits has what they own, and the village joins", () => {
  const now = asked.realm ?? assert.fail();
  const ada = bandOf(now, "ada") ?? assert.fail();
  const near = withMap(asked, { ...now, bands: [{ ...ada, hex: at(1, 2) }] });
  const raid = { person: "ada", hex: at(2, 2) };
  const { game } = raidBattle(mini, errands, near, raid);
  const lost = afterRaid(mini, errands, near, raid, over(game.battle, false)).realm;
  assert.equal(lost?.settlements.length, 1);
  const won = afterRaid(mini, errands, near, raid, over(game.battle, true)).realm ?? assert.fail();
  assert.equal(won.purse.parts, (now.purse.parts ?? 0) + 5);
  assert.equal(settlementOn(won, at(3, 0))?.id, "hamlet");
  assert.deepEqual(readRealm(mini, troubled, { ada: "amber", ben: "violet" }, won), won);
});

test("where somebody has founded a village before the camp came to the map, nobody camps, and the errand is done", () => {
  const now = asked.realm ?? assert.fail();
  const home = now.settlements[0] ?? assert.fail();
  const older = { ...now, settlements: [home, { ...home, id: "new-1", hex: at(2, 2) }] };
  const read = readRealm(mini, troubled, { ada: "amber", ben: "violet" }, older) ?? assert.fail();
  assert.deepEqual(read.held, ["camp"]);
  assert.deepEqual(
    read.settlements.map(({ id }) => id),
    ["home", "new-1", "hamlet"],
  );
});
