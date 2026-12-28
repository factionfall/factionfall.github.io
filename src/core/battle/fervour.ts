// Stronger with everybody who falls, on whichever side (GAME_DESIGN §6). Worked out from who is still standing, so there is
// nothing to keep in the state.
import { type Rules, unitDef } from "../rules.ts";
import { type BattleState, isStanding, type Squad } from "./state.ts";

/** Percent on top of everything it does. 0 for everybody who has no fervour. */
export function fervourOf(rules: Rules, battle: Pick<BattleState, "squads">, { unit }: Pick<Squad, "unit">) {
  const { fervour } = unitDef(rules, unit);
  if (!fervour) return 0;
  const fallen = battle.squads.reduce((count, squad) => count + (isStanding(squad) ? 0 : 1), 0);
  return Math.min(fallen * fervour.each, fervour.most);
}
