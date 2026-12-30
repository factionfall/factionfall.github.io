#!/usr/bin/env node
// lessons – AI against AI in the practice battles of a story: can each be won, and does what it teaches happen?
//
// Usage:   npm run lessons -- [--story arena] [--games 20] [--level easy] [--player hard] [--only hill,hook]
//                            [--campaign [--visits 2] [--tally 30]] [--seconds 50]
//          --campaign: the battles of the campaigns instead, with everybody as far as they can have come by then
//          --visits: so many chapters of the same act were won before, where they can be chosen freely
//          --tally: how many the company has routed by then. Without it three for each battle
//          --seconds: no new battle after that. What is shown are the battles that were finished
//          --level of the enemy (a lesson begins with "easy"), --player: how well the learner plays
// Output:  one line per lesson: won, rounds, and how often each telling event happens in a battle
import { join } from "node:path";
import { parseArgs } from "node:util";
import { isMainThread, workerData } from "node:worker_threads";
import { chooseBattleCommand } from "../../src/ai/battle/choose.ts";
import { SKILLS } from "../../src/ai/battle/skill.ts";
import { apply } from "../../src/core/apply.ts";
import { battleGame } from "../../src/core/battle/fromStory.ts";
import { findSquad } from "../../src/core/battle/state.ts";
import { chapterOf, companyOf, nowIn, riseTo, startCampaign, talkNow } from "../../src/core/campaign.ts";
import { chapterBattle } from "../../src/core/campaignBattle.ts";
import { fail, helpFrom } from "../lib/cli.mjs";
import { readPack, storiesRoot } from "../lib/stories.mjs";
import { inThreads, workOn } from "../lib/threads.mjs";

const MAX_ROUNDS = 30;
/** Moves, blows and turns are in every battle. */
const USUAL =
  /^(?:turnStarted|roundStarted|squadMoved|squadHit|squadRouted|squadDefended|squadWaited|battleEnded)$/;

if (isMainThread) {
  helpFrom(import.meta.url);
  await main().catch((error) => fail(error.message));
} else {
  const { dir, ids, games, levels, visits, tally, until } = workerData;
  const rules = await readPack(dir);
  const known = new Map(battlesOf(rules).map((def) => [def.id, def]));
  // One of each before the second of any: whenever time is up, all have been played about as often
  workOn((index) => {
    if (Date.now() > until) return null;
    const def = known.get(ids[index % ids.length]);
    return play(rules, def, Math.floor(index / ids.length) + 1, levels, visits, tally);
  });
}

function battlesOf({ battles, campaigns = [] }) {
  const chapters = campaigns.flatMap((campaign) =>
    campaign.acts.flatMap(({ chapters }) => chapters.map(({ id }) => ({ id, campaign }))),
  );
  return [...battles, ...chapters];
}

/** The battle of a chapter after everything before it: always the first answer, and those who rise take turns with their talents. */
function chapterGame(rules, campaign, id, seed, visits, tally) {
  let state = startCampaign(campaign, { difficulty: "normal", seed });
  for (let now = nowIn(campaign, state); now; now = nowIn(campaign, state)) {
    const chapter = now.open.find((one) => one.id === id);
    const act = campaign.acts.find((one) => one.id === now.act);
    const won = act.chapters.filter((one) => state.done.includes(one.id)).length;
    if (chapter && (act.visits === undefined || won >= visits)) break;
    const free = now.open.filter((one) => one.id !== id);
    const next = free[seed % free.length];
    state = { ...state, done: [...state.done, next.id], tally: state.tally + 3 };
    for (let talk = talkNow(campaign, state); talk; talk = talkNow(campaign, state)) {
      const choices = talk.choice
        ? { ...state.choices, [talk.choice.id]: talk.choice.options[0] }
        : state.choices;
      state = { ...state, heard: [...state.heard, talk.id], choices };
    }
    for (const { person, rises } of companyOf(rules, campaign, state))
      if (rises.length > 0)
        state = riseTo(rules, campaign, state, person.id, rises[(seed + person.id.length) % rises.length]);
  }
  if (tally !== undefined) state = { ...state, tally };
  return chapterBattle(rules, campaign, state, chapterOf(campaign, id)).game;
}

/** One battle: whether the learner won, the rounds, and what happened how often. */
function play(rules, def, seed, levels, visits, tally) {
  const seen = {};
  let game = def.campaign
    ? chapterGame(rules, def.campaign, def.id, seed, visits, tally)
    : battleGame(rules, def, { controllers: {}, difficulty: "normal", seed });
  while (!game.battle.winner && game.battle.round <= MAX_ROUNDS) {
    const { side } = findSquad(game.battle, game.battle.active);
    const skill = SKILLS[side === "attacker" ? levels.player : levels.level];
    const result = apply(rules, game, chooseBattleCommand(rules, game.battle, skill, game.random));
    if (!result.ok) throw new Error(result.reason);
    game = result.state;
    for (const { type } of result.events) if (!USUAL.test(type)) seen[type] = (seen[type] ?? 0) + 1;
  }
  return {
    won: game.battle.winner === "attacker",
    rounds: game.battle.round,
    seen,
    foe: game.battle.sides.defender,
  };
}

async function main() {
  const { values } = parseArgs({
    options: {
      story: { type: "string", default: "arena" },
      games: { type: "string", default: "20" },
      level: { type: "string", default: "easy" },
      player: { type: "string", default: "hard" },
      only: { type: "string" },
      campaign: { type: "boolean", default: false },
      tally: { type: "string" },
      visits: { type: "string", default: "0" },
      seconds: { type: "string", default: "50" },
    },
  });
  if (!SKILLS[values.level] || !SKILLS[values.player])
    throw new Error(`Levels are ${Object.keys(SKILLS).join(", ")}`);
  const dir = join(storiesRoot, values.story);
  const only = values.only?.split(",");
  const ids = battlesOf(await readPack(dir))
    .filter(
      ({ id, practice, guide, campaign }) =>
        (values.campaign ? campaign : practice || guide) && (!only || only.includes(id)),
    )
    .map(({ id }) => id);
  if (ids.length === 0) throw new Error("No such lesson");
  const games = Number(values.games);
  const levels = { level: values.level, player: values.player };
  const until = Date.now() + Number(values.seconds) * 1000;
  const given = {
    dir,
    ids,
    games,
    levels,
    visits: Number(values.visits),
    tally: values.tally && Number(values.tally),
    until,
  };
  const all = await inThreads(import.meta.url, given, ids.length * games);
  if (all.length < ids.length * games || all.includes(undefined)) throw new Error("A thread has given up");
  for (const [index, id] of ids.entries()) {
    const played = all.filter((one, at) => one && at % ids.length === index);
    if (played.length === 0) {
      console.log(`${id.padEnd(8)} no battle finished in time`);
      continue;
    }
    const seen = {};
    for (const one of played)
      for (const [type, count] of Object.entries(one.seen)) seen[type] = (seen[type] ?? 0) + count;
    const events = Object.entries(seen).map(
      ([type, count]) => `${type} ${(count / played.length).toFixed(1)}`,
    );
    const rounds = played.reduce((sum, one) => sum + one.rounds, 0) / played.length;
    const won = played.filter((one) => one.won).length;
    // Where the enemy depends on what was done before
    const foes = [...new Set(played.map(({ foe }) => foe))].map((foe) => {
      const against = played.filter((one) => one.foe === foe);
      return `${foe} ${against.filter((one) => one.won).length}/${against.length}`;
    });
    if (foes.length > 1) events.unshift(`[${foes.join(", ")}]`);
    console.log(`${id.padEnd(8)} ${won}/${played.length}  ${rounds.toFixed(1)} rounds  ${events.join(", ")}`);
  }
}
