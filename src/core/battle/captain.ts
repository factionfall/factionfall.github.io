// Battles that are over as soon as one certain squad falls (GAME_DESIGN §6): each side has a captain to guard and one to get at,
// however many others still stand.
import { type Rules, unitDef } from "../rules.ts";
import type { BattleState, Side, Squad } from "./state.ts";

/** The strongest of a side, the first one of equals. */
export function strongestOf(rules: Rules, squads: readonly Squad[], side: Side): Squad {
  const worth = ({ unit, health }: Squad) => unitDef(rules, unit).attack * health;
  return squads
    .filter((squad) => squad.side === side)
    .reduce((best, squad) => (worth(squad) > worth(best) ? squad : best));
}

export const isCaptain = ({ captains }: Pick<BattleState, "captains">, { id, side }: Squad): boolean =>
  captains?.ids[side] === id;
