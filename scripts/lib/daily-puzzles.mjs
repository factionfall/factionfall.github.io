// A year of puzzles, one for each day (GAME_DESIGN §6): found once by scripts/build/daily-puzzles.mjs, each with a way to solve it,
// so that whether they can still be solved is a matter of playing that way again.
import { applyBattle } from "../../src/core/battle/apply.ts";
import { puzzleCode, readPuzzle } from "../../src/core/puzzleCode.ts";
import { draftGame, draftOf } from "../../src/core/puzzleDraft.ts";

export const DAYS = 7;

/** Without the print at its end: values may change as long as it can still be solved, and a test sees to that. */
export const codeOf = (pack, def) => {
  const draft = draftOf(pack, pack.ladders[0], def);
  return draft && puzzleCode(pack, draft).replace(/\.[^.]*$/, "");
};

export const draftFrom = (rules, code) => readPuzzle(rules, rules.ladders[0], `${code}.`)?.draft ?? null;

/** Does this way still win? */
export function stillWins(rules, code, line) {
  const draft = draftFrom(rules, code);
  if (!draft) return false;
  let { battle } = draftGame(rules, draft);
  for (const command of line) {
    const result = applyBattle(rules, battle, command);
    if (!result.ok) return false;
    battle = result.battle;
  }
  return battle.winner === "attacker";
}

/** A line of the list: how hard it is, the way to win, the puzzle. */
export const written = ({ share, lines, line, code, map }) =>
  [share, lines, map, code, JSON.stringify(line)].join("\t");

export function readList(text) {
  return text
    .split("\n")
    .filter(Boolean)
    .map((entry) => {
      const [share, lines, map, code, line] = entry.split("\t");
      return { share: Number(share), lines: Number(lines), map, code, line: JSON.parse(line) };
    });
}

/** Few beginnings that are right and few ways to the end make it hard. Counted in places, as the two have nothing else in common. */
function byHardness(all) {
  const placed = (value) => {
    const sorted = all.map(value).sort((a, b) => b - a);
    return (one) => sorted.indexOf(value(one));
  };
  const [share, lines] = [placed((one) => one.share), placed((one) => one.lines)];
  const hard = (one) => share(one) + lines(one);
  return all.toSorted((a, b) => hard(a) - hard(b) || (a.code < b.code ? -1 : 1));
}

/** Weeks from Monday, easy, to Sunday, hard. In a week and from one to the next no ground comes twice if it can be helped. */
export function inWeeks(list) {
  const weeks = Math.floor(list.length / DAYS);
  const sorted = byHardness(list).slice(0, weeks * DAYS);
  const days = Array.from({ length: DAYS }, (_, day) => sorted.slice(day * weeks, (day + 1) * weeks));
  const order = [];
  for (let at = 0; at < weeks * DAYS; at++) {
    const left = days[at % DAYS];
    const recent = new Set(order.slice(-DAYS * 2).map(({ map }) => map));
    const next = left.findIndex(({ map }) => !recent.has(map));
    order.push(...left.splice(Math.max(next, 0), 1));
  }
  return order.map(({ code }) => code);
}
