#!/usr/bin/env node
// lessons – AI against AI in the practice battles of a story: can each be won, and does what it teaches happen?
//
// Usage:   npm run lessons -- [--story arena] [--games 20] [--level easy] [--player hard] [--only hill,hook] [--campaign]
//          --campaign: the battles of the campaigns instead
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
  const { dir, ids, games, levels } = workerData;
  const rules = await readPack(dir);
  const known = new Map(battlesOf(rules).map((def) => [def.id, def]));
  workOn((index) => play(rules, known.get(ids[Math.floor(index / games)]), (index % games) + 1, levels));
}

/** Those of a campaign with everybody as they begin: whoever has risen by then has it easier. */
function battlesOf({ battles, campaigns = [] }) {
  const chapters = campaigns.flatMap(({ acts }) => acts.flatMap((act) => act.chapters));
  return [...battles, ...chapters.map(({ id, battle }) => ({ ...battle, id, chapter: true }))];
}

/** One battle: whether the learner won, the rounds, and what happened how often. */
function play(rules, def, seed, levels) {
  const seen = {};
  let game = battleGame(rules, def, { controllers: {}, difficulty: "normal", seed });
  while (!game.battle.winner && game.battle.round <= MAX_ROUNDS) {
    const { side } = findSquad(game.battle, game.battle.active);
    const skill = SKILLS[side === "attacker" ? levels.player : levels.level];
    const result = apply(rules, game, chooseBattleCommand(rules, game.battle, skill, game.random));
    if (!result.ok) throw new Error(result.reason);
    game = result.state;
    for (const { type } of result.events) if (!USUAL.test(type)) seen[type] = (seen[type] ?? 0) + 1;
  }
  return { won: game.battle.winner === "attacker", rounds: game.battle.round, seen };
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
    },
  });
  if (!SKILLS[values.level] || !SKILLS[values.player])
    throw new Error(`Levels are ${Object.keys(SKILLS).join(", ")}`);
  const dir = join(storiesRoot, values.story);
  const only = values.only?.split(",");
  const ids = battlesOf(await readPack(dir))
    .filter(
      ({ id, practice, guide, chapter }) =>
        (values.campaign ? chapter : practice || guide) && (!only || only.includes(id)),
    )
    .map(({ id }) => id);
  if (ids.length === 0) throw new Error("No such lesson");
  const games = Number(values.games);
  const levels = { level: values.level, player: values.player };
  const all = await inThreads(import.meta.url, { dir, ids, games, levels }, ids.length * games);
  if (all.length < ids.length * games || all.includes(undefined)) throw new Error("A thread has given up");
  for (const [index, id] of ids.entries()) {
    const played = all.slice(index * games, (index + 1) * games);
    const seen = {};
    for (const one of played)
      for (const [type, count] of Object.entries(one.seen)) seen[type] = (seen[type] ?? 0) + count;
    const events = Object.entries(seen).map(([type, count]) => `${type} ${(count / games).toFixed(1)}`);
    const rounds = played.reduce((sum, one) => sum + one.rounds, 0) / games;
    const won = played.filter((one) => one.won).length;
    console.log(`${id.padEnd(8)} ${won}/${games}  ${rounds.toFixed(1)} rounds  ${events.join(", ")}`);
  }
}
