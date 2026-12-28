// A weapon that burns or freezes for its next attacks (GAME_DESIGN §6). Fire does more harm, past armour. Ice numbs whoever is hit:
// they strike nobody back in this round. One at a time, so somebody has to choose.
import type { BattleEvent, RuleError } from "../commands.ts";
import { type BattleState, changeSquad, findSquad, type Squad, type SquadId } from "./state.ts";

export type Weapon = NonNullable<Squad["weapon"]>;

/** `harm` 0: it is ice. */
export function imbue(battle: BattleState, squad: Squad, target: Squad, weapon: Weapon) {
  const old = target.weapon;
  // For themselves they could just as well attack
  if (target.id === squad.id) return "noTarget" satisfies RuleError;
  if (old && old.harm === weapon.harm && old.attacks >= weapon.attacks) return "noEffect" satisfies RuleError;
  const event: BattleEvent = { type: "weaponImbued", squad: squad.id, target: target.id, ...weapon };
  return { battle: changeSquad(battle, target.id, { weapon }), events: [event] };
}

/** What each blow of its attack does on top. */
export const burnsWith = ({ weapon }: Pick<Squad, "weapon">): number => weapon?.harm ?? 0;

/** After all blows of an attack and before the answer. */
export function sheathed(battle: BattleState, { id, weapon }: Squad, target: SquadId): BattleState {
  if (!weapon) return battle;
  const left = weapon.attacks > 1 ? { ...weapon, attacks: weapon.attacks - 1 } : null;
  const after = changeSquad(battle, id, { weapon: left });
  return weapon.harm === 0 && findSquad(after, target)
    ? changeSquad(after, target, { countered: true })
    : after;
}
