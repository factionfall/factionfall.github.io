// More force for a single blow (GAME_DESIGN §6): somebody else has roused the squad, or it has gathered force by itself.
import type { BattleEvent, RuleError } from "../commands.ts";
import { type Rules, unitDef } from "../rules.ts";
import { type BattleState, changeSquad, type Squad } from "./state.ts";

type Gathering = Pick<Squad, "unit" | "charge">;

/** Whether it has gathered all the force it can. False for everybody who gathers none. */
export function isCharged(rules: Rules, { unit, charge }: Gathering): boolean {
  const def = unitDef(rules, unit).charge;
  return def !== undefined && charge >= def.turns;
}

/** A turn of the squad has begun. */
export const gathered = (rules: Rules, { unit, charge }: Gathering): number =>
  Math.min(charge + 1, unitDef(rules, unit).charge?.turns ?? 0);

/** Percent that its next attack does on top. Added, not multiplied: both together would rout anybody. */
export const forceOf = (rules: Rules, squad: Gathering & Pick<Squad, "boost">): number =>
  squad.boost + (isCharged(rules, squad) ? (unitDef(rules, squad.unit).charge?.percent ?? 0) : 0);

/** After its attack, whatever that has done. What it has gathered too little of stays. */
export function spent(rules: Rules, battle: BattleState, squad: Squad): BattleState {
  if (forceOf(rules, squad) === 0) return battle;
  return changeSquad(battle, squad.id, { boost: 0, ...(isCharged(rules, squad) && { charge: 0 }) });
}

type Effect = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/** Does not add up either: the stronger one counts. */
export function rouse(battle: BattleState, squad: Squad, target: Squad, percent: number): Effect | RuleError {
  if (target.id === squad.id) return "noTarget";
  if (target.boost >= percent) return "noEffect";
  return {
    battle: changeSquad(battle, target.id, { boost: percent }),
    events: [{ type: "squadRoused", squad: squad.id, target: target.id, percent }],
  };
}

export function ward(battle: BattleState, squad: Squad, target: Squad, hits: number): Effect | RuleError {
  if (target.ward >= hits) return "noEffect";
  return {
    battle: changeSquad(battle, target.id, { ward: hits }),
    events: [{ type: "squadWarded", squad: squad.id, target: target.id, hits }],
  };
}
