// An army put together by the player for a free battle (GAME_DESIGN §6): as many squads as the ladder allows, for a budget
// that is the same for both sides. The enemies come with the same roles, or with an army that is drawn.
import type { Amounts, LadderDef, LadderFreeDef } from "../story/types.ts";
import type { Trainings } from "./battle/state.ts";
import { worthOf } from "./ladder.ts";
import { strengthOf, trainingsFor } from "./ladderBalance.ts";
import { ledArmy } from "./ladderBattle.ts";
import { recruitRoles } from "./ladderMerge.ts";
import type { Rng } from "./rng.ts";
import { type Rules, unitDef } from "./rules.ts";
import type { FactionId } from "./state.ts";
import { canPay, minus, sumOf } from "./world/economy.ts";

/** A role and its rank, from 1. */
export type Slot = LadderFreeDef["squads"][number];
export type Army = readonly Slot[];

/** What an army costs, recruiting and every rise included. */
export const armyWorth = (rules: Rules, def: LadderDef, faction: FactionId, army: Army): Amounts =>
  sumOf(...ledArmy(rules, def, faction, army, false).map((unit) => worthOf(rules, unit)));

/** Highest rank of a role. */
export function ranksOf(rules: Rules, def: LadderDef, faction: FactionId, role: number): number {
  let ranks = 0;
  for (let unit = def.armies[faction]?.[role]; unit !== undefined; ranks++)
    unit = unitDef(rules, unit).evolves?.to[0];
  return ranks;
}

/** Whether somebody can join, or the whole army is too much already. */
export function fits(
  rules: Rules,
  def: LadderDef,
  faction: FactionId,
  army: Army,
  budget = def.custom?.budget,
): boolean {
  if (!budget || army.length > def.limit) return false;
  const known = army.every(({ role, rank }) => {
    return Number.isSafeInteger(rank) && rank >= 1 && rank <= ranksOf(rules, def, faction, role);
  });
  return known && canPay(budget, armyWorth(rules, def, faction, army));
}

/** For the other side. A faction may have a role with fewer ranks. */
export const sameRoles = (rules: Rules, def: LadderDef, faction: FactionId, army: Army): Army =>
  army.map(({ role, rank }) => ({ role, rank: Math.min(rank, ranksOf(rules, def, faction, role)) }));

/**
 * Many squads first, then ranks, and at last whoever still fits. For the same price many beginners beat a few masters, so
 * an army of half the size would be an easy victory.
 */
export function drawArmy(
  rules: Rules,
  def: LadderDef,
  faction: FactionId,
  rng: Rng,
  budget = def.custom?.budget,
): Army {
  // Those who have merged are for whoever thinks about it: drawn, one of them would take the place of a whole army
  const roles = [...recruitRoles(def)].sort((a, b) => a - b).filter((role) => def.armies[faction]?.[role]);
  let army: Army = [];
  const hire = (most: number) => {
    while (army.length < most) {
      const open = roles
        .map((role) => [...army, { role, rank: 1 }])
        .filter((one) => fits(rules, def, faction, one, budget));
      if (open.length === 0) return;
      army = rng.pick(open);
    }
  };
  hire(def.limit - rng.int(Math.ceil(def.limit / 3)));
  for (;;) {
    const raised = army
      .map((_, index) => army.map((one, at) => (at === index ? { ...one, rank: one.rank + 1 } : one)))
      .filter((one) => fits(rules, def, faction, one, budget));
    if (raised.length === 0) break;
    army = rng.pick(raised);
  }
  hire(def.limit);
  return army;
}

/** What is left of the budget. */
export const leftOf = (rules: Rules, def: LadderDef, faction: FactionId, army: Army): Amounts =>
  sumOf(def.custom?.budget ?? {}, minus(armyWorth(rules, def, faction, army)));

type Side = { readonly faction: FactionId; readonly army: Army };

/**
 * What the weaker one of two armies gets, null if they are equal. Both are compared as if they were of one faction, once of each:
 * the factions themselves are balanced, whatever their values say.
 */
export function evenedOut(rules: Rules, def: LadderDef, sides: readonly [Side, Side]): Trainings | null {
  if (!def.balance) return null;
  const { each, times } = def.balance;
  const inside = (faction: FactionId, { army }: Side) =>
    ledArmy(rules, def, faction, sameRoles(rules, def, faction, army), false);
  const fighters = (units: readonly string[]) => units.map((unit) => ({ unit }));
  const [one, two] = sides;
  const strength = (own: Side, foe: Side) =>
    sides.reduce(
      (all, { faction }) =>
        all * strengthOf(rules, fighters(inside(faction, own)), fighters(inside(faction, foe))),
      1,
    );
  const [first, second] = [strength(one, two), strength(two, one)];
  if (first === second) return null;
  const [weak, strong] = first < second ? [one, two] : [two, one];
  const left = trainingsFor(rules, def, inside(weak.faction, weak), inside(weak.faction, strong));
  return left > 0 ? { side: weak === one ? "attacker" : "defender", left, each, times } : null;
}

/** From a setting of the device: null if it is no army of this ladder. */
export function readArmy(rules: Rules, def: LadderDef, faction: FactionId, stored: unknown): Army | null {
  if (!Array.isArray(stored) || stored.length === 0) return null;
  const army = stored.map((one: Partial<Slot> | null) => ({
    role: Number(one?.role),
    rank: Number(one?.rank),
  }));
  return fits(rules, def, faction, army) ? army : null;
}
