// Thieves and highwaymen (GAME_DESIGN §6). The one takes what protects its target and is off before the answer comes: whoever cuts
// off its way has it. The other goes for whoever stands alone: whoever stays together has nothing to fear.
import type { BattleEvent } from "../commands.ts";
import { distance } from "../hex.ts";
import { type Rules, unitDef } from "../rules.ts";
import { carry } from "./current.ts";
import { wayOut } from "./scare.ts";
import { moveAlong } from "./shove.ts";
import { type BattleState, changeSquad, findSquad, isStanding, type Squad, type SquadId } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/** Percent on top of its attack on this one. */
export function preyOn(rules: Rules, battle: BattleState, { unit }: Squad, target: Squad): number {
  const { preys = 0 } = unitDef(rules, unit);
  return preys > 0 && isAlone(battle, target) ? preys : 0;
}

/** Nobody of their own stands beside them. */
export const isAlone = ({ squads }: Pick<BattleState, "squads">, { id, side, hex }: Squad): boolean =>
  !squads.some(
    (other) => other.side === side && other.id !== id && isStanding(other) && distance(other.hex, hex) === 1,
  );

/** What it takes counts for the blow that follows already. Null: there is nothing to take. */
export function rob(rules: Rules, battle: BattleState, squad: Squad, target: Squad): Step | null {
  const { shield, ward, boost } = target;
  if (!unitDef(rules, squad.unit).snatches || shield + ward + boost === 0) return null;
  const bare = changeSquad(battle, target.id, { shield: 0, ward: 0, boost: 0 });
  const loot = {
    shield: squad.shield + shield,
    ward: Math.max(squad.ward, ward),
    boost: Math.max(squad.boost, boost),
  };
  return {
    battle: changeSquad(bare, squad.id, loot),
    events: [{ type: "squadRobbed", squad: squad.id, target: target.id, ...loot }],
  };
}

/** Null: it does not run, or there is nowhere to run to. */
export function runOff(rules: Rules, battle: BattleState, id: SquadId, from: SquadId): Step | null {
  const [squad, target] = [findSquad(battle, id), findSquad(battle, from)];
  if (!squad || !target || !isStanding(squad)) return null;
  const { snatches = 0 } = unitDef(rules, squad.unit);
  const way = snatches > 0 ? wayOut(rules, battle, target, squad, snatches) : null;
  const moved = way && moveAlong(rules, battle, squad, way, way.length);
  if (!moved) return null;
  const there = findSquad(moved.battle, id);
  const carried = there && isStanding(there) ? carry(rules, moved.battle, id) : null;
  return {
    battle: carried?.battle ?? moved.battle,
    events: [
      { type: "squadSlipped", squad: id, path: moved.path },
      ...moved.events,
      ...(carried?.events ?? []),
    ],
  };
}
