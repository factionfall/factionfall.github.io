// What an army has done since it began (GAME_DESIGN §6), over all its battles: something to smile about at the end of a series.
// It changes nothing.
import type { LadderDef, LadderTitleDef } from "../story/types.ts";
import type { Achieved } from "./ladderBadges.ts";

export type Tally = {
  readonly battles: number;
  readonly rounds: number;
  /** Own squads that did not stand at the end. */
  readonly lost: number;
  readonly chasm: number;
  readonly ground: number;
  readonly warded: number;
  readonly leaders: number;
  /** The most in one turn, and with one blow: not a sum. */
  readonly blast: number;
  readonly blow: number;
};

const NOTHING: Tally = {
  ...{ battles: 0, rounds: 0, lost: 0, chasm: 0, ground: 0, warded: 0, leaders: 0 },
  ...{ blast: 0, blow: 0 },
};

export const counted = (before: Tally = NOTHING, done: Achieved): Tally => ({
  battles: before.battles + 1,
  rounds: before.rounds + done.rounds,
  lost: before.lost + done.lost,
  chasm: before.chasm + done.chasm,
  ground: before.ground + done.ground,
  warded: before.warded + done.warded,
  leaders: before.leaders + done.leaders,
  blast: Math.max(before.blast, done.blast),
  blow: Math.max(before.blow, done.blow),
});

/** What the army may call itself, in the order of the story. */
export const titlesOf = ({ titles = [] }: LadderDef, tally: Tally): readonly LadderTitleDef[] =>
  titles.filter(({ of, count }) => tally[of] >= count);

/** From storage. Undefined if anything about it is wrong: then it begins anew. */
export function readTally(stored: unknown): Tally | undefined {
  if (typeof stored !== "object" || stored === null) return undefined;
  const values = stored as Record<string, unknown>;
  const names = Object.keys(NOTHING) as (keyof Tally)[];
  if (!names.every((name) => Number.isSafeInteger(values[name]) && Number(values[name]) >= 0))
    return undefined;
  return Object.fromEntries(names.map((name) => [name, values[name]])) as Tally;
}
