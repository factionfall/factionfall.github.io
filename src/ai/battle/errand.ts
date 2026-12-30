// What the task of a battle means for the AI (GAME_DESIGN §6): how far somebody who is escorted still has to go, and who has time.

import { type BattleState, findSquad, isStanding, type Side, type Squad } from "../../core/battle/state.ts";
import { isEscorted } from "../../core/battle/task.ts";
import type { HexKey } from "../../core/hex.ts";
import type { Distances } from "./distances.ts";

/** One movement point of the way of whoever is escorted. More than a wound, or they would never leave the others. */
const STEP = 40;
/** All enemies who can get to them together would rout them before their next turn. The search only looks at the first reply. */
const SURROUNDED = 600;

/** What is left of the way and who lies in wait on it, against the side that has to go it. 0 without such a task. */
export function errand(distances: Distances, battle: BattleState, side: Side): number {
  const { task } = battle;
  if (task?.kind !== "escort") return 0;
  const guest = findSquad(battle, task.squad);
  if (!guest || !isStanding(guest)) return 0;
  const way = distances.walk(battle, guest.side)(guest.unit);
  const from = distances.numberOf(guest.hex);
  const left = Math.min(...arrivals(battle, task.to).map((hex) => way(from, distances.numberOf(hex))));
  const against = STEP * left + Math.floor((SURROUNDED * danger(distances, battle, guest)) / 100);
  return side === task.side ? -against : against;
}

/** Percent of what the guest can still take that everybody who gets there with one turn would do. */
function danger(distances: Distances, battle: BattleState, guest: Squad): number {
  const { armour } = distances.profile(guest.unit);
  const at = distances.numberOf(guest.hex);
  let harm = 0;
  for (const squad of battle.squads) {
    if (squad.side === guest.side || !isStanding(squad)) continue;
    const { attack, speed } = distances.profile(squad.unit);
    const way = distances.on(battle, squad.side)(squad.unit)(distances.numberOf(squad.hex), at);
    if (way <= speed) harm += Math.max(1, attack - armour);
  }
  return Math.min(100, Math.floor((100 * harm) / (guest.health + guest.shield)));
}

const arrivals = ({ board }: BattleState, to: readonly HexKey[]) =>
  to.flatMap((key) => board[key]?.hex ?? []);

/** Whoever only has to hold out does not need to go and look for anybody, nor does whoever is escorted. */
export function hasTime(battle: BattleState, id: string, side: Side): boolean {
  const { task } = battle;
  return isEscorted(battle, { id }) || (task?.kind === "hold" && task.side === side);
}

/** Their time runs out: the others win by waiting. */
export const isPressed = ({ task }: BattleState, side: Side): boolean =>
  task?.kind === "hold" && task.side !== side;
