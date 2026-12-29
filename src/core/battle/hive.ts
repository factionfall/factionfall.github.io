// Beehives (GAME_DESIGN §6): whoever is nearest when one breaks has the bees after them, on either side. They sting at the start of each
// turn until water or fire drives them off, and go for the next one when the one they are after has fallen.
import type { BattleEvent } from "../commands.ts";
import { distance, type Hex, hexKey } from "../hex.ts";
import { type Rules, terrainDef } from "../rules.ts";
import { hurt, routed } from "./effects.ts";
import { type BattleState, changeSquad, findSquad, isStanding, type SquadId } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/** Of those who are equally near they take an enemy of whoever acts: nobody breaks a hive for themselves. */
export function loose(before: BattleState, from: Hex, harm: number, left: SquadId | null = null): Step {
  const battle = left === null ? before : changeSquad(before, left, { swarm: 0 });
  const own = findSquad(battle, battle.active)?.side;
  const [target] = battle.squads
    .filter(isStanding)
    .map((squad) => ({ squad, away: 2 * distance(squad.hex, from) + (squad.side === own ? 1 : 0) }))
    .sort((a, b) => a.away - b.away);
  if (!target) return { battle, events: [] };
  const { id, swarm } = target.squad;
  return {
    battle: changeSquad(battle, id, { swarm: Math.max(swarm, harm) }),
    events: [{ type: "swarmCame", squad: id, from, left, harm: Math.max(swarm, harm) }],
  };
}

/** Whether bees do not follow anybody here. */
export function drivesOff(rules: Rules, { board, fires }: BattleState, hex: Hex): boolean {
  const field = board[hexKey(hex)];
  return fires[hexKey(hex)] !== undefined || (field && terrainDef(rules, field.terrain).wet) === true;
}

/** After whatever has happened: who has got rid of them, and who has fallen, so that they go on. */
export function swarmOn(rules: Rules, before: BattleState): Step {
  let battle = before;
  const events: BattleEvent[] = [];
  for (const { id, hex, swarm } of before.squads) {
    if (swarm === 0) continue;
    const squad = findSquad(battle, id);
    if (squad && isStanding(squad)) {
      if (!drivesOff(rules, battle, hex)) continue;
      battle = driven(battle, id);
      events.push({ type: "swarmLeft", squad: id });
      continue;
    }
    const next = loose(battle, hex, swarm, id);
    battle = next.battle;
    events.push(...next.events);
  }
  return { battle, events };
}

export const driven = (battle: BattleState, id: SquadId): BattleState =>
  changeSquad(battle, id, { swarm: 0 });

/** A turn of the squad begins. */
export function sting(battle: BattleState, id: SquadId): Step {
  const squad = findSquad(battle, id);
  if (!squad?.swarm || !isStanding(squad)) return { battle, events: [] };
  const hit = hurt(battle, id, squad.swarm);
  return {
    battle: hit.battle,
    events: [{ type: "swarmStung", squad: id, ...hit.loss }, ...routed(hit.loss.health, id)],
  };
}
