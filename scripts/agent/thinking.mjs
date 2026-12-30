#!/usr/bin/env node
// thinking – how long does the AI think at each place of a ladder? The first commands of one free battle at each, one after the
// other: a rule that asks for the same ways again and again shows up as one place that is far slower than the rest.
//
// Usage:   npm run thinking -- [--story arena] [--place war-camp,yard] [--commands 40] [--size fray] [--level hard] [--seed 1] [--seconds 50]
//          --commands  of each battle, from its beginning, when most squads are still there
//          --seconds   no new battle after this time; the output says which places are missing
// Output:  one line per place, the slowest first: median and slowest command in ms, and what that one was. Nothing else should run
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { parseArgs } from "node:util";
import { chooseBattleCommand } from "../../src/ai/battle/choose.ts";
import { SKILLS } from "../../src/ai/battle/skill.ts";
import { apply } from "../../src/core/apply.ts";
import { freeBattle, freePlaces } from "../../src/core/ladderFree.ts";
import { fail, helpFrom } from "../lib/cli.mjs";
import { readPack, storiesRoot } from "../lib/stories.mjs";

helpFrom(import.meta.url);
const { values } = parseArgs({
  options: {
    story: { type: "string", default: "arena" },
    place: { type: "string" },
    commands: { type: "string", default: "40" },
    size: { type: "string", default: "fray" },
    level: { type: "string", default: "hard" },
    seed: { type: "string", default: "1" },
    seconds: { type: "string", default: "50" },
  },
});
const pack = await readPack(join(storiesRoot, values.story));
const [def] = pack.ladders ?? [];
if (!def?.free) fail(`${values.story} has no free battles`);
if (!SKILLS[values.level]) fail(`Unknown level "${values.level}"`);
const known = freePlaces(def);
const places = values.place?.split(",") ?? known;
for (const place of places) if (!known.includes(place)) fail(`Unknown place "${place}": ${known.join(" ")}`);
const factions = Object.keys(def.armies);
const seed = Number(values.seed);

function timed(place, index) {
  const [own, other] = [0, 1].map((shift) => factions[(index + shift) % factions.length]);
  let game = freeBattle(pack, def, { place, size: values.size, own, other, opponent: values.level }, seed);
  const taken = [];
  while (taken.length < Number(values.commands) && !game.battle.winner) {
    const before = performance.now();
    const command = chooseBattleCommand(pack, game.battle, SKILLS[values.level], game.random);
    taken.push({ ms: performance.now() - before, type: command.type, squad: command.squad });
    const result = apply(pack, game, command);
    if (!result.ok) throw new Error(`${place}: ${command.type}: ${result.reason}`);
    game = result.state;
  }
  taken.sort((a, b) => a.ms - b.ms);
  const unitOf = (id) => game.battle.squads.find((squad) => squad.id === id)?.unit ?? id;
  const last = taken.at(-1);
  return {
    place,
    median: taken[taken.length >> 1].ms,
    most: last.ms,
    what: `${last.type} ${unitOf(last.squad)}`,
  };
}

// The first battle would pay for the engine that is still warming up
timed(places[0], 0);
const end = performance.now() + Number(values.seconds) * 1000;
const rows = [];
for (const [index, place] of places.entries()) if (performance.now() < end) rows.push(timed(place, index));
const width = Math.max(...places.map((place) => place.length));
console.log(`${"place".padEnd(width)}  median  slowest`);
for (const { place, median, most, what } of rows.toSorted((a, b) => b.most - a.most))
  console.log(
    `${place.padEnd(width)} ${median.toFixed(0).padStart(4)} ms ${most.toFixed(0).padStart(5)} ms  ${what}`,
  );
const missing = places.slice(rows.length);
if (missing.length > 0) console.log(`missing: ${missing.join(" ")}`);
