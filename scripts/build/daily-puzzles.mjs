#!/usr/bin/env node
// daily-puzzles – the puzzles of the day of a story: looks for new ones on the ground of its puzzles, keeps each with a way to solve
// it in test/fixtures/daily-puzzles.tsv, and writes them as weeks from easy to hard into stories/<id>/daily.ts.
//
// Usage:   npm run daily-puzzles -- [--seconds 50] [--weeks 52] [--threads 6]
//          Looks until there are enough for so many weeks, or the time is up: call it again to go on. Those that cannot be solved any
//          more after a change of the rules or of a unit are thrown out first.   --seconds 0  only does that, and writes
// Output:  how many there are, and how many are still missing
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { isMainThread, workerData } from "node:worker_threads";
import { fail, helpFrom, repoRoot } from "../lib/cli.mjs";
import { codeOf, DAYS, inWeeks, readList, stillWins, written } from "../lib/daily-puzzles.mjs";
import { candidate, judge } from "../lib/puzzle.mjs";
import { readPack, storiesRoot } from "../lib/stories.mjs";
import { inThreads, workOn } from "../lib/threads.mjs";

const STORY = "arena";
const list = join(repoRoot, "test/fixtures/daily-puzzles.tsv");
/** States. Small ones only: a phone shows eight times six hexes, and nobody should have to think for an hour every day. */
const MOST = 12_000;
const ALL = 60_000;
const MANY = 1_000_000;

if (isMainThread) {
  helpFrom(import.meta.url);
  await main().catch((error) => fail(error.message));
} else {
  const { dir, maps, from, until, wanted, count } = workerData;
  const rules = await readPack(dir);
  const good = (found) =>
    found && found.lines > 0 && !found.idle && found.uses.length > 0 && found.share <= 25 && found.share > 0;
  workOn((index) => {
    if (Date.now() > until || Atomics.load(count, 0) >= wanted) return null;
    const map = maps[index % maps.length];
    const { def, pack } = candidate(rules, map, from + index, MOST, {});
    if (!def || !good(judge(pack, def, { most: MOST, busy: true }))) return null;
    const found = judge(pack, def, { most: ALL });
    const code = good(found) && codeOf(pack, def);
    if (!code) return null;
    Atomics.add(count, 0, 1);
    return { share: found.share, lines: found.lines, line: found.line, code, map };
  });
}

async function main() {
  const { values } = parseArgs({
    options: {
      seconds: { type: "string", default: "50" },
      weeks: { type: "string", default: "52" },
      threads: { type: "string", default: "6" },
    },
  });
  const dir = join(storiesRoot, STORY);
  const rules = await readPack(dir);
  const before = existsSync(list) ? readList(readFileSync(list, "utf8")) : [];
  const known = before.filter(({ code, line }) => stillWins(rules, code, line));
  const missing = Number(values.weeks) * DAYS - known.length;
  const maps = [...new Set(rules.battles.filter(({ puzzle }) => puzzle).map(({ map }) => map))];
  const data = {
    ...{ dir, maps, wanted: missing, from: Math.floor(Date.now() / 1000) % 1e9 },
    until: Date.now() + Number(values.seconds) * 1000,
    count: new Int32Array(new SharedArrayBuffer(4)),
  };
  const found =
    missing > 0 && Number(values.seconds) > 0
      ? (await inThreads(import.meta.url, data, MANY, Number(values.threads))).filter(Boolean)
      : [];
  const all = [...new Map([...known, ...found].map((one) => [one.code, one])).values()];
  writeFileSync(list, `${all.map(written).join("\n")}\n`);
  const weeks = inWeeks(all.slice(0, Number(values.weeks) * DAYS));
  writeFileSync(
    join(dir, "daily.ts"),
    `// One puzzle for each day, a week after the other, from Monday (easy) to Sunday (hard). Made by npm run daily-puzzles.
export const riddles: readonly string[] = [
${weeks.map((code) => `  "${code}",`).join("\n")}
];
`,
  );
  console.log(
    `✓ ${all.length} puzzles, ${weeks.length / DAYS} weeks, ${before.length - known.length} thrown out, ${found.length} new, ${Math.max(0, Number(values.weeks) * DAYS - all.length)} missing`,
  );
}
