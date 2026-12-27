// Two armies that are chosen in turn (GAME_DESIGN §6): each takes one fighter after the other for the same budget and sees what the
// other one takes, so the choice is an answer. Who begins would always answer less, therefore two in a row from then on.
import type { LadderDef } from "../story/types.ts";
import { type Army, fits, leftOf, ranksOf, type Slot } from "./ladderCustom.ts";
import { recruitRoles } from "./ladderMerge.ts";
import type { Rng } from "./rng.ts";
import type { Rules } from "./rules.ts";
import type { FactionId } from "./state.ts";

/** `0` begins. */
export type Seat = 0 | 1;
export type Draft = {
  readonly factions: readonly [FactionId, FactionId];
  readonly armies: readonly [Army, Army];
  /** Whoever wants nobody else. */
  readonly done: readonly [boolean, boolean];
  /** How many have been taken by both. */
  readonly taken: number;
};

export const startDraft = (one: FactionId, two: FactionId): Draft => ({
  ...{ factions: [one, two], armies: [[], []], done: [false, false], taken: 0 },
});

const canTake = (rules: Rules, def: LadderDef, { factions, armies }: Draft, seat: Seat, slot: Slot) =>
  fits(rules, def, factions[seat], [...armies[seat], slot]);

/** Everybody of a rank, merged ones included, who can still come. */
export function openSlots(rules: Rules, def: LadderDef, draft: Draft, seat: Seat): readonly Slot[] {
  const faction = draft.factions[seat];
  return (def.armies[faction] ?? []).flatMap((_, role) =>
    Array.from({ length: ranksOf(rules, def, faction, role) }, (_none, index) => ({
      role,
      rank: index + 1,
    })).filter((slot) => canTake(rules, def, draft, seat, slot)),
  );
}

/** Null: both armies are complete. */
export function seatOf(rules: Rules, def: LadderDef, draft: Draft): Seat | null {
  const open = ([0, 1] as const).filter(
    (seat) => !draft.done[seat] && openSlots(rules, def, draft, seat).length > 0,
  );
  // 0, 1 1, 0 0, 1 1, …
  const next: Seat = Math.floor((draft.taken + 1) / 2) % 2 === 0 ? 0 : 1;
  return open.includes(next) ? next : (open[0] ?? null);
}

/** `slot` null: enough. Not before there is somebody to fight. Whatever is not allowed changes nothing. */
export function take(rules: Rules, def: LadderDef, draft: Draft, slot: Slot | null): Draft {
  const seat = seatOf(rules, def, draft);
  if (seat === null) return draft;
  const only = <Value>(all: readonly [Value, Value], value: Value): readonly [Value, Value] =>
    seat === 0 ? [value, all[1]] : [all[0], value];
  const army = draft.armies[seat];
  if (!slot) return army.length > 0 ? { ...draft, done: only(draft.done, true) } : draft;
  if (!canTake(rules, def, draft, seat, slot)) return draft;
  return { ...draft, armies: only(draft.armies, [...army, slot]), taken: draft.taken + 1 };
}

/**
 * For the AI: spreads what it has over as many as may come, because for the same price many beginners beat a few masters.
 * Null: nobody is left for it.
 */
export function likely(rules: Rules, def: LadderDef, draft: Draft, seat: Seat, rng: Rng): Slot | null {
  const faction = draft.factions[seat];
  const army = draft.armies[seat];
  const roles = recruitRoles(def);
  const slots = openSlots(rules, def, draft, seat).filter(({ role }) => roles.has(role));
  if (slots.length === 0) return null;
  const left = (more: Army) =>
    Object.values(leftOf(rules, def, faction, [...army, ...more])).reduce((sum, one) => sum + one, 0);
  const share = left([]) / (def.limit - army.length);
  const far = (slot: Slot) => Math.abs(left([]) - left([slot]) - share);
  const best = Math.min(...slots.map(far));
  // Also those who are only a little off, or everybody would always bring the same
  return rng.pick(slots.filter((slot) => far(slot) <= best + share / 2));
}
