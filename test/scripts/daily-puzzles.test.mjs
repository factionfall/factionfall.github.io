// Whether every puzzle of the day can still be solved: plays the known way to win again. After a change of the rules or of a unit that
// breaks some, `npm run daily-puzzles` throws them out and looks for others.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot } from "../../scripts/lib/cli.mjs";
import { DAYS, inWeeks, readList, stillWins, written } from "../../scripts/lib/daily-puzzles.mjs";
import arena from "../../stories/arena/story.ts";

const text = readFileSync(join(repoRoot, "test/fixtures/daily-puzzles.tsv"), "utf8");
const list = readList(text);
const { riddles } = arena.ladders[0];

test("each can still be solved", () => {
  const lines = new Map(list.map(({ code, line }) => [code, line]));
  const broken = riddles.filter((code) => !lines.has(code) || !stillWins(arena, code, lines.get(code)));
  assert.deepEqual(broken, []);
});

test("the list says the same after reading it", () => {
  assert.equal(`${list.map(written).join("\n")}\n`, text);
});

test("weeks go from easy to hard, whole ones only", () => {
  const some = Array.from({ length: 3 * DAYS + 2 }, (_, at) => ({
    ...{ share: 30 - at, lines: 100 - at, map: `m${at}`, code: String(at).padStart(2, "0") },
  }));
  const order = inWeeks(some).map(Number);
  assert.equal(order.length, 3 * DAYS);
  // Everything of a Monday is easier than anything of a Tuesday
  for (let at = 0; at < order.length; at++) assert.equal(Math.floor(order[at] / 3), at % DAYS);
});
