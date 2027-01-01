#!/usr/bin/env node
// realm – a simple player raises armies in the campaign of a story: is there enough to build with, and can the enemy be beaten?
//
// Usage:   npm run realm -- [--story arena] [--games 10] [--level normal] [--player hard] [--seconds 50] [--log] [--ready] [--only hot-stone,three-rings]
//          --log: one game, round by round
//          --ready: only what comes after the last round, with a full army of each people that takes turns
//          --only: one battle a game, one of these chapters, with a full army of each people that takes turns
//          --seconds: then every game stops, and only the battles until then are shown
// Output:  how many places, settlements, structures and squads there are at the end, and how often each battle was won.
//          A battle that has to be won is fought again once, by the next army
import { join } from "node:path";
import { parseArgs } from "node:util";
import { isMainThread, workerData } from "node:worker_threads";
import { chooseBattleCommand } from "../../src/ai/battle/choose.ts";
import { SKILLS } from "../../src/ai/battle/skill.ts";
import { apply } from "../../src/core/apply.ts";
import {
  chapterOf,
  companyOf,
  hear,
  nowIn,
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
  raidBattle,
} from "../../src/core/campaignBattle.ts";
import { distance, hexFrom } from "../../src/core/hex.ts";
import { foesOf, marchTo, reachOf } from "../../src/core/realm/march.ts";
import { endRound } from "../../src/core/realm/round.ts";
import {
  build,
  buildRefusal,
  guestOf,
  hire,
  hireRefusal,
  hiresOf,
  train,
  trainingFor,
} from "../../src/core/realm/settle.ts";
import { canPay, guardsOf, hostOn, isDue, isExplored, placeOn, spotOf } from "../../src/core/realm/state.ts";
import { unitDef } from "../../src/core/rules.ts";
import { fail, helpFrom } from "../lib/cli.mjs";
import { readPack, storiesRoot } from "../lib/stories.mjs";
import { inThreads, workOn } from "../lib/threads.mjs";

const PLAN = [
  "barracks",
  "storehouse",
  "shooting-range",
  "training-yard",
  "shrine",
  "infirmary",
  "great-hall",
  "high-wall",
];
const VILLAGE = ["barracks", "shooting-range", "great-hall"];
const MAX_ROUNDS = 30;

if (isMainThread) {
  helpFrom(import.meta.url);
  await main().catch((error) => fail(error.message));
} else {
  const { dir, levels, until, log, ready, only } = workerData;
  const rules = await readPack(dir);
  workOn((index) =>
    Date.now() > until ? null : play(rules, index + 1, levels, { log, until, ready, only }),
  );
}

function fight(rules, start, levels) {
  let game = start;
  while (!game.battle.winner && game.battle.round <= MAX_ROUNDS) {
    const { side } = game.battle.squads.find(({ id }) => id === game.battle.active);
    const skill = SKILLS[side === "attacker" ? levels.player : levels.level];
    const result = apply(rules, game, chooseBattleCommand(rules, game.battle, skill, game.random));
    if (!result.ok) throw new Error(result.reason);
    game = result.state;
  }
  return game.battle.winner ? game.battle : { ...game.battle, winner: "defender" };
}

/** Whatever is said, and whoever may rise. */
function settle(rules, def, before, seed) {
  let state = before;
  for (let talk = talkNow(def, state); talk; talk = talkNow(def, state)) {
    const open = talk.choice?.options.filter((one) => !talk.closed.includes(one)) ?? [];
    state = hear(state, talk, open[seed % open.length]);
  }
  for (const { person, rises } of companyOf(rules, def, state))
    if (rises.length > 0) state = riseTo(rules, def, state, person.id, rises[seed % rises.length]);
  return state;
}

function play(rules, seed, levels, { log, until, ready, only }) {
  const [def] = rules.campaigns;
  const act = realmActOf(def);
  const map = act.realm;
  const battles = [];
  const say = (text) => log && console.log(text);
  let state = startCampaign(def, { difficulty: levels.level, seed });
  while (nowIn(def, state).act !== act.id) {
    const { id } = nowIn(def, state).open[0];
    const start = chapterBattle(rules, def, state, chapterOf(def, id)).game.battle;
    const squads = start.squads.map((one) => (one.side === "defender" ? { ...one, health: 0 } : one));
    state = settle(
      rules,
      def,
      afterChapter(rules, def, state, chapterOf(def, id), { ...start, squads, winner: "attacker" }),
      seed,
    );
  }
  const change = (realm) => {
    state = { ...state, realm };
  };
  if (only) {
    // An army as it is in the middle of the act: nobody has learned anything yet
    change({ ...readyRealm(rules, def, map, state.realm, 0), round: 5 });
    const chapter = chapterOf(def, only[seed % only.length]);
    const { person } = turned(state.realm.bands, Math.floor(seed / only.length))[0];
    const battle = fight(rules, chapterBattle(rules, def, state, chapter, person).game, levels);
    return { battles: [[chapter.id, battle.winner === "attacker"]] };
  }
  if (ready) change(readyRealm(rules, def, map, state.realm, 2));
  while (!isDue(map, state.realm)) {
    if (Date.now() > until) return { battles };
    const { round } = state.realm;
    spend(rules, map, () => state.realm, change);
    for (const { person } of state.realm.bands) {
      for (let step = 0; step < map.march; step++) {
        const band = state.realm.bands.find((one) => one.person === person);
        const foe = foesOf(map, state.realm, band)
          .map((hex) => ({ hex, foes: foesOn(map, state, hex) }))
          .filter(({ foes }) => foes <= band.squads.length && isFit(rules, band))
          .sort((a, b) => a.foes - b.foes)[0];
        if (foe) {
          const host = hostOn(map, state.realm, foe.hex);
          const name = host?.visit ?? placeOn(map, foe.hex).id;
          const chapter = host && chapterOf(def, host.visit);
          const { game } = chapter
            ? chapterBattle(rules, def, state, chapter, person)
            : raidBattle(rules, def, state, { person, hex: foe.hex });
          const battle = fight(rules, game, levels);
          const won = battle.winner === "attacker";
          battles.push([name, won]);
          state = chapter
            ? afterChapter(rules, def, state, chapter, battle, person)
            : afterRaid(rules, def, state, { person, hex: foe.hex }, battle);
          state = settle(rules, def, state, seed);
          say(`  ${person} (${band.squads.length + 1}) ${won ? "wins" : "LOSES"} ${name}`);
          break;
        }
        const reach = [...reachOf(rules, map, state.realm, band)].map(hexFrom);
        const goal = goalOf(rules, map, state.realm, band);
        const best = goal && reach.sort((a, b) => distance(a, goal) - distance(b, goal))[0];
        if (!best || distance(best, goal) >= distance(band.hex, goal)) break;
        const moved = marchTo(rules, map, state.realm, person, best);
        change(moved.state);
        if (moved.found) say(`  ${person} finds ${moved.found.place}`);
      }
    }
    spend(rules, map, () => state.realm, change);
    const next = endRound(rules, map, state.realm);
    change(next.state);
    const purse = Object.values(state.realm.purse).join("/");
    const news = next.news.flatMap((one) =>
      one.type === "built"
        ? [`${one.settlement}: ${one.structure}`]
        : one.type === "raid"
          ? [`raid ${one.place} ${one.held ? "held" : "LOST"}`]
          : [],
    );
    say(
      `${round}: purse ${purse}, armies ${state.realm.bands.map((one) => one.squads.length + 1).join(" ")}  ${news.join(", ")}`,
    );
  }
  const { realm } = state;
  const result = {
    places: realm.held.length - realm.raided.length,
    settlements: realm.settlements.length,
    structures: realm.settlements.reduce((sum, { built }) => sum + built.length, 0),
    squads: realm.bands.reduce((sum, { squads }) => sum + squads.length + 1, 0),
    left: Object.values(realm.purse),
    visits: state.done.filter((id) => map.settlements.some(({ visit }) => visit === id)).length,
  };
  state = settle(rules, def, state, seed);
  for (let now = nowIn(def, state); now; now = nowIn(def, state)) {
    if (Date.now() > until) return { ...result, battles };
    const chapter = now.open[0];
    const bands = ready
      ? turned(bandsFor(rules, def, state), seed + state.done.length)
      : [...bandsFor(rules, def, state)].sort((a, b) => worth(rules, b) - worth(rules, a));
    for (let go = 0; go < 3; go++) {
      const { person } = bands[go % bands.length];
      const battle =
        go === 2 ? null : fight(rules, chapterBattle(rules, def, state, chapter, person).game, levels);
      if (battle) battles.push([chapter.id, battle.winner === "attacker"]);
      if (battle)
        say(`${chapter.id}: ${person} ${battle.winner === "attacker" ? "wins" : "LOSES"} in ${battle.round}`);
      const over = battle ?? {
        ...chapterBattle(rules, def, state, chapter, person).game.battle,
        winner: "attacker",
      };
      state = afterChapter(rules, def, state, chapter, over, person);
      if (over.winner === "attacker") break;
    }
    state = settle(rules, def, state, seed);
  }
  return { ...result, battles };
}

function turned(list, by) {
  return list.map((_, index) => list[(index + by) % list.length]);
}

function worth(rules, { squads, health }) {
  return squads.reduce((sum, { unit, health: left }) => sum + left + unitDef(rules, unit).attack, health / 3);
}

function isFit(rules, { squads, health }) {
  return health > 60 && squads.every((one) => one.health * 2 > unitDef(rules, one.unit).health);
}

function foesOn(map, state, hex) {
  const host = hostOn(map, state.realm, hex);
  return host ? 5 : guardsOf(map, state.realm, placeOn(map, hex)).units.length;
}

/** The enemy is there, and everybody has a full army of the usual kind. `learned`: so many of them have risen once. */
function readyRealm(rules, def, map, realm, learned) {
  const all = [...map.bands, ...map.settlements.flatMap(({ band }) => band ?? [])];
  const bands = all.map(({ person, units }) => {
    const { faction } = def.people.find(({ id }) => id === person);
    const squads = [...units, map.people[faction]].map((unit, index) => {
      const own = index < learned ? unitDef(rules, unit).evolves.to[0] : unit;
      return { unit: own, health: unitDef(rules, own).health };
    });
    return { ...realm.bands[0], person, faction, squads };
  });
  return { ...realm, bands, round: map.rounds + 1 };
}

/** Home if it is hurt or few, otherwise the nearest thing that can be had, or the nearest that nobody has seen. */
function goalOf(rules, map, realm, band) {
  const near = (hexes) => hexes.sort((a, b) => distance(a, band.hex) - distance(b, band.hex))[0];
  const weak = !isFit(rules, band) || band.squads.length < 3 || (realm.round > 4 && band.squads.length < 4);
  const home = near(
    realm.settlements.filter(({ faction }) => faction === band.faction).map(({ hex }) => hex),
  );
  if (weak && home) return home;
  const open = map.places
    .filter((place) => !realm.held.includes(place.id) || realm.raided.includes(place.id))
    .filter((place) => (guardsOf(map, realm, place)?.units.length ?? 0) <= band.squads.length)
    .map(spotOf);
  const hosts = map.settlements
    .filter(
      (one) =>
        // Whoever has an errand joins by itself, once the camp is taken
        !one.errand &&
        hostOn(map, realm, spotOf(one)) &&
        foesOn(map, { realm }, spotOf(one)) <= band.squads.length,
    )
    .map(spotOf);
  return near([...open, ...hosts].filter((hex) => isExplored(realm, hex))) ?? near([...open, ...hosts]);
}

function spend(rules, map, now, change) {
  for (const { id } of now().settlements) {
    const home = now().settlements.find((one) => one.id === id);
    const plan = home.slots > 3 ? PLAN : VILLAGE;
    const plot = plan.find((one) => !home.built.includes(one));
    if (plot && !buildRefusal(map, now(), home, plot)) change(build(map, now(), id, plot));
    const offers = [...hiresOf(map, home)].reverse();
    // Whoever shoots needs somebody in front
    const next = () =>
      offers.find(
        ({ unit, price }) =>
          !hireRefusal(map, now(), home, price) &&
          guestOf(now(), home).squads.filter((one) => one.unit === unit).length < 2,
      );
    for (let offer = next(); offer; offer = next()) change(hire(rules, map, now(), id, offer.unit));
  }
  for (const { person } of now().bands)
    for (let index = 0; index < now().bands.find((one) => one.person === person).squads.length; index++) {
      const band = now().bands.find((one) => one.person === person);
      const training = trainingFor(rules, map, now(), band, band.squads[index]);
      if (training && canPay(now().purse, training.price))
        change(train(rules, map, now(), person, index, training.to[0]));
    }
}

async function main() {
  const { values } = parseArgs({
    options: {
      story: { type: "string", default: "arena" },
      games: { type: "string", default: "10" },
      level: { type: "string", default: "normal" },
      player: { type: "string", default: "hard" },
      seconds: { type: "string", default: "50" },
      log: { type: "boolean", default: false },
      ready: { type: "boolean", default: false },
      only: { type: "string" },
    },
  });
  if (!SKILLS[values.level] || !SKILLS[values.player])
    throw new Error(`Levels are ${Object.keys(SKILLS).join(", ")}`);
  const given = {
    dir: join(storiesRoot, values.story),
    levels: { level: values.level, player: values.player },
    until: Date.now() + Number(values.seconds) * 1000,
    log: values.log,
    ready: values.ready,
    only: values.only?.split(","),
  };
  const all = (await inThreads(import.meta.url, given, values.log ? 1 : Number(values.games))).filter(
    Boolean,
  );
  const arrived = all.filter(({ squads }) => squads);
  const mean = (value) => (arrived.reduce((sum, one) => sum + value(one), 0) / arrived.length).toFixed(1);
  if (arrived.length > 0)
    console.log(
      `${arrived.length} games. When the enemy comes: ${mean((one) => one.places)} places, ${mean((one) => one.settlements)} settlements,`,
    );
  if (arrived.length > 0)
    console.log(
      `  ${mean((one) => one.structures)} structures, ${mean((one) => one.squads)} squads, ${mean((one) => one.visits)} visits, left over ${mean((one) => one.left[0])} and ${mean((one) => one.left[1])}`,
    );
  const names = [...new Set(all.flatMap(({ battles }) => battles.map(([name]) => name)))];
  for (const name of names) {
    const played = all.flatMap(({ battles }) => battles.filter(([one]) => one === name));
    console.log(`  ${name.padEnd(16)} ${played.filter(([, won]) => won).length}/${played.length}`);
  }
}
