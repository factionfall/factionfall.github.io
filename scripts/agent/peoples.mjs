#!/usr/bin/env node
// peoples – the factions of a ladder against each other, AI against AI with the same roles on both sides: who wins how often?
//
// Usage:   npm run peoples -- [--story arena] [--games 8] [--faction dwarves] [--against orcs] [--sizes skirmish,fray] [--level normal] [--tune dwarves.health=+8%] [--seed 1] [--seconds 120]
//          --games    how often each pairing meets from either side, so it is twice as many battles
//          --faction  only the pairings of this one: enough to try values for it, and three times as fast
//          --against  with --faction: only this one pairing, to be sure about it
//          --sizes    of the free battles of the ladder, in turn
//          --tune     other values for this run, more than once if needed: a faction, a kind or a form, in percent or added,
//                     as in dwarves.axeman.speed=+1 or humans.guard.abilities.0.reload=+1
//          --seed     other places, boards and luck. The same seed always gives the same result
//          --count    events, as in squadPassed,squadSummoned: how often each faction causes them in a battle
//          --seconds  no new battles after this time; the output says how many are missing
// Example: npm run peoples -- --faction dwarves --tune dwarves.health=+8%
// Output:  one line per faction: percent won against each other one (goal 35–65), in all (goal 45–55), by how much
//          that can be off, and for each size. Never several runs at once: each uses the whole computer
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { isMainThread, workerData } from "node:worker_threads";
import { SKILLS } from "../../src/ai/battle/skill.ts";
import { fail, helpFrom } from "../lib/cli.mjs";
import { peopleJobs, peoplesText, playPeoples, tuned } from "../lib/peoples.mjs";
import { readPack, storiesRoot } from "../lib/stories.mjs";
import { inThreads, workOn } from "../lib/threads.mjs";

if (isMainThread) {
  helpFrom(import.meta.url);
  await main().catch((error) => fail(error.message));
} else {
  const { dir, jobs, level, tune, until, counted } = workerData;
  const rules = tuned(await readPack(dir), tune);
  workOn((index) =>
    Date.now() > until ? null : playPeoples(rules, rules.ladders[0], jobs[index], level, counted),
  );
}

async function main() {
  const { values } = parseArgs({
    options: {
      story: { type: "string", default: "arena" },
      games: { type: "string", default: "8" },
      faction: { type: "string" },
      against: { type: "string" },
      sizes: { type: "string", default: "skirmish,fray" },
      level: { type: "string", default: "normal" },
      tune: { type: "string", multiple: true, default: [] },
      seed: { type: "string", default: "1" },
      seconds: { type: "string", default: "120" },
      count: { type: "string", default: "" },
    },
  });
  for (const name of ["games", "seed", "seconds"])
    if (!/^[1-9]\d*$/.test(values[name])) throw new Error(`--${name} needs a whole number from 1`);
  if (!SKILLS[values.level]) throw new Error(`Unknown level "${values.level}"`);
  const dir = join(storiesRoot, values.story);
  const rules = tuned(await readPack(dir), values.tune);
  const [def] = rules.ladders ?? [];
  if (!def) throw new Error(`${values.story} has no ladder`);
  const jobs = peopleJobs(def, {
    games: Number(values.games),
    seed: Number(values.seed),
    sizes: values.sizes.split(","),
    faction: values.faction,
    against: values.against,
  });
  const until = Date.now() + Number(values.seconds) * 1000;
  const data = { dir, jobs, level: values.level, tune: values.tune, until, counted: values.count.split(",") };
  const results = await inThreads(import.meta.url, data, jobs.length, availableParallelism() - 1);
  console.log(peoplesText(jobs, results));
  if (!values.count) return;
  // Per battle in which the faction takes part
  const sums = {};
  for (const played of results.filter(Boolean))
    for (const [name, count] of Object.entries(played.seen)) sums[name] = (sums[name] ?? 0) + count;
  for (const [name, count] of Object.entries(sums).sort()) {
    const faction = name.split(" ")[1];
    const battles = jobs.filter(({ own, other }, index) => results[index] && [own, other].includes(faction));
    console.log(`${name}: ${(count / battles.length).toFixed(2)} in a battle`);
  }
}
