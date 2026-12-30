#!/usr/bin/env node
// puzzles – can every puzzle of a story be solved, and how hard is it? It tries everything, so the answer is certain.
//
// Usage:   npm run puzzles -- [--story arena] [--only last-powder] [--line]
//          --line            also prints the first solution found
//          --find riddle-ice looks for new ones on this map instead: other squads, and its obstacles in other places
//          [--obstacles gong,keg: these instead of its own] [--with squadFell: an event that has to be part of it]
//          [--need squadBounced,obstacleToppled: events without which it cannot be solved, each of them; slower and certain] [--unit orcs.herald: one of the player, orcs.shaman.2 in a higher rank] [--gate oak-gate: one to break instead of the enemies] [--seconds 40] [--seed 1] [--best 5]
// Example: npm run puzzles -- --find riddle-ice --seconds 30
// Output:  one line per puzzle: ways to win, first turns after which it can still be won, what the solution makes use of,
//          whether the AI wins it by chance. Exit code 1 if one cannot be solved, or without all squads. --find: as JSON
import { join } from "node:path";
import { parseArgs } from "node:util";
import { isMainThread, workerData } from "node:worker_threads";
import { fail, helpFrom } from "../lib/cli.mjs";
import { candidate, judge, judged, solve, startOf } from "../lib/puzzle.mjs";
import { readPack, storiesRoot } from "../lib/stories.mjs";
import { inThreads, workOn } from "../lib/threads.mjs";

const MOST = 25_000;
const FEW = 12_000;
/** Of a good one everything is looked at, or the number of ways would be wrong. */
const ALL = 250_000;
const MANY = 1_000_000;

if (isMainThread) {
  helpFrom(import.meta.url);
  await main().catch((error) => fail(error.message));
} else {
  const { dir, map, seed, until, values, ids } = workerData;
  const rules = await readPack(dir);
  const kinds = values?.obstacles?.split(",");
  const needs = values?.need?.split(",") ?? [];
  const known = new Map(rules.battles.map((def) => [def.id, def]));
  workOn((index) => {
    // The check of those that are there already
    if (ids) return judge(rules, known.get(ids[index]));
    if (Date.now() > until) return null;
    const { def, pack } = candidate(rules, map, seed * MANY + index, FEW, {
      must: values.unit,
      kinds,
      needs,
      gate: values.gate,
    });
    if (!def) return { why: "nothing to gain" };
    // Everybody is needed, few beginnings are right, and the ground or an ability has to help
    const flaw = (found) => {
      if (!found) return "too much";
      if (found.lines === 0) return "no way";
      if (found.idle) return "not everybody is needed";
      if (found.uses.length === 0) return "plain";
      if (found.share > 15) return "too easy";
      return values.with && !found.uses.includes(values.with) ? `without ${values.with}` : null;
    };
    const quick = flaw(judge(pack, def, { most: MOST, busy: true }));
    if (quick) return { why: quick };
    const start = startOf(pack, def);
    for (const without of needs)
      if (solve(pack, start, { most: MOST, busy: true, without })?.lines !== 0)
        return { why: `also without ${without}` };
    const found = judge(pack, def, { most: ALL });
    const why = flaw(found);
    if (why) return { why };
    for (const without of needs)
      if (solve(pack, start, { most: ALL, without })?.lines !== 0) return { why: `also without ${without}` };
    return { index, found, def, obstacles: pack.maps[0].obstacles };
  });
}

async function main() {
  const { values } = parseArgs({
    options: {
      story: { type: "string", default: "arena" },
      only: { type: "string" },
      line: { type: "boolean", default: false },
      find: { type: "string" },
      gate: { type: "string" },
      obstacles: { type: "string" },
      with: { type: "string" },
      need: { type: "string" },
      unit: { type: "string" },
      seconds: { type: "string", default: "40" },
      seed: { type: "string", default: "1" },
      best: { type: "string", default: "5" },
    },
  });
  const dir = join(storiesRoot, values.story);
  const rules = await readPack(dir);
  if (values.find) {
    const data = {
      dir,
      map: values.find,
      seed: Number(values.seed),
      until: Date.now() + values.seconds * 1000,
      values,
    };
    if (!rules.maps.some(({ id }) => id === values.find)) throw new Error(`Unknown map "${values.find}"`);
    for (const kind of values.obstacles?.split(",") ?? [])
      if (!rules.obstacles.some(({ id }) => id === kind)) throw new Error(`Unknown obstacle "${kind}"`);
    const tried = (await inThreads(import.meta.url, data, MANY)).filter(Boolean);
    const all = tried.filter(({ found }) => found);
    all.sort((a, b) => b.found.uses.length - a.found.uses.length || a.found.share - b.found.share);
    const reasons = Object.entries(Object.groupBy(tried, ({ why }) => why ?? "good"));
    console.log(`${tried.length} tried: ${reasons.map(([why, some]) => `${some.length} ${why}`).join(", ")}`);
    for (const { found, def, obstacles } of all.slice(0, Number(values.best)))
      console.log(`${judged(found)}\n${JSON.stringify({ def, obstacles })}\n${found.steps.join("\n")}\n`);
    return;
  }
  const puzzles = rules.battles.filter(({ id, puzzle }) => puzzle && (!values.only || id === values.only));
  if (puzzles.length === 0) throw new Error("No such puzzle");
  let bad = 0;
  const ids = puzzles.map(({ id }) => id);
  const all = await inThreads(import.meta.url, { dir, ids }, ids.length);
  for (const [index, found] of all.entries()) {
    if (!found) throw new Error(`No answer for ${ids[index]}`);
    if (found.lines === 0 || found.idle) bad++;
    console.log(`${ids[index].padEnd(16)} ${judged(found)}`);
    if (values.line) console.log(found.steps.map((step) => `  ${step}`).join("\n"));
  }
  if (bad > 0) throw new Error(`${bad} cannot be solved, or without all squads`);
}
