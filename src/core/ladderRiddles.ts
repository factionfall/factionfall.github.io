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

/** What the device remembers: days in a row, up to `solvedOn`. */
export type RiddleRecord = { readonly solvedOn: number; readonly streak: number };

/** A missed day ends the streak. */
export const streakOn = ({ solvedOn, streak }: RiddleRecord, day: number): number =>
  solvedOn === day || solvedOn === day - 1 ? streak : 0;

export const addSolved = (record: RiddleRecord, day: number): RiddleRecord =>
  record.solvedOn === day ? record : { solvedOn: day, streak: streakOn(record, day) + 1 };

/** From a setting of the device, which may be old or broken: then it begins anew. */
export function readRiddles(stored: unknown): RiddleRecord {
  const { solvedOn, streak } = (stored ?? {}) as Partial<RiddleRecord>;
  const fits = [solvedOn, streak].every((one) => Number.isSafeInteger(one) && (one as number) >= 0);
  return fits ? ({ solvedOn, streak } as RiddleRecord) : { solvedOn: 0, streak: 0 };
}
