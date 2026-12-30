// The puzzle of the day (GAME_DESIGN §6): the story brings a year of them, a week after the other, from Monday (easy) to Sunday
// (hard), and the date says which one it is. Everybody has the same one.
import type { LadderDef } from "../story/types.ts";
import { puzzleCode, readPuzzle } from "./puzzleCode.ts";
import type { Rules } from "./rules.ts";

const WEEK = 7;
/** Day 0 was a Thursday. */
const MONDAY = 3;

/** As a text that can be passed on and is still the same puzzle tomorrow. Null: the story has none. */
export function riddleOn(rules: Rules, def: LadderDef, day: number): string | null {
  const { riddles = [] } = def;
  const weeks = Math.floor(riddles.length / WEEK);
  if (weeks === 0) return null;
  const at = (day + MONDAY) % (weeks * WEEK);
  // The story leaves out the print: nobody has to be warned, as a test sees to it that all can be solved
  const read = readPuzzle(rules, def, `${riddles[at]}.`);
  return read && puzzleCode(rules, read.draft);
}

/** What the device remembers: days in a row, up to `solvedOn`, and which days of the last week are solved, in order. */
export type RiddleRecord = {
  readonly solvedOn: number;
  readonly streak: number;
  readonly solved: readonly number[];
};

/** Today and the six days before: so far back a missed one can be made up for. */
export const lastWeek = (day: number): number[] =>
  Array.from({ length: WEEK }, (_, at) => day - WEEK + 1 + at);

/** A missed day ends the streak. */
export const streakOn = ({ solvedOn, streak }: RiddleRecord, day: number): number =>
  solvedOn === day || solvedOn === day - 1 ? streak : 0;

export const isSolved = ({ solved }: RiddleRecord, day: number): boolean => solved.includes(day);

/** In order, and nothing that is too old to be seen. */
function withDay(solved: readonly number[], day: number): number[] {
  const all = [...new Set([...solved, day])].sort((a, b) => a - b);
  return all.filter((one) => one > (all.at(-1) ?? 0) - WEEK);
}

export const addSolved = (record: RiddleRecord, day: number): RiddleRecord =>
  record.solvedOn === day
    ? record
    : { solvedOn: day, streak: streakOn(record, day) + 1, solved: withDay(record.solved, day) };

/** One that was missed. It does not count for the days in a row, or nobody would have to come back the next day. */
export const makeUp = (record: RiddleRecord, day: number): RiddleRecord =>
  isSolved(record, day) ? record : { ...record, solved: withDay(record.solved, day) };

const isDay = (one: unknown): one is number => Number.isSafeInteger(one) && (one as number) >= 0;

/** From a setting of the device, which may be old or broken: then it begins anew. */
export function readRiddles(stored: unknown): RiddleRecord {
  const { solvedOn, streak, solved } = (stored ?? {}) as Partial<Record<keyof RiddleRecord, unknown>>;
  if (!isDay(solvedOn) || !isDay(streak)) return { solvedOn: 0, streak: 0, solved: [] };
  // Before 1.21.0 only the days in a row were kept
  const days = Array.isArray(solved)
    ? solved.filter(isDay)
    : lastWeek(solvedOn).slice(-Math.min(streak, WEEK) || WEEK);
  return { solvedOn, streak, solved: [...new Set(days)].sort((a, b) => a - b) };
}
