// The courage of a side (GAME_DESIGN §6): hits and routed enemies fill it, and once it is full the next attack strikes twice.
// No chance in it, and both sides see how far it is, so the one plans with it and the other can plan against it.
import type { BattleEvent } from "../commands.ts";
import { factionDef, type Rules } from "../rules.ts";
import { type BattleState, findSquad, otherSide, type Side } from "./state.ts";

const SIDES: readonly Side[] = ["attacker", "defender"];

export type Morale = { readonly points: number; readonly full: number };

/** Null for everybody whose faction has none. */
export function moraleOf(
  rules: Rules,
  { sides, morale }: Pick<BattleState, "sides" | "morale">,
  side: Side,
): Morale | null {
  const def = factionDef(rules, sides[side]).morale;
  return def ? { points: morale[side], full: def.full } : null;
}

/** Whether the next attack of the side strikes twice. */
export function isInspired(rules: Rules, battle: BattleState, side: Side): boolean {
  const morale = moraleOf(rules, battle, side);
  return morale !== null && morale.points >= morale.full;
}

export const calmed = (battle: BattleState, side: Side): BattleState => ({
  ...battle,
  morale: { ...battle.morale, [side]: 0 },
});

/** What the events of a command have done to it. A second blow has used it up, so only what comes from then on counts. */
export function withMorale(
  rules: Rules,
  battle: BattleState,
  events: readonly BattleEvent[],
): { battle: BattleState; events: readonly BattleEvent[] } {
  let after = battle;
  const full: BattleEvent[] = [];
  for (const side of SIDES) {
    const def = factionDef(rules, battle.sides[side]).morale;
    if (!def) continue;
    const before = battle.morale[side];
    const sideOf = (id: string) => findSquad(battle, id)?.side;
    const used = events.findIndex(
      (event) => event.type === "squadHit" && event.again && sideOf(event.squad) === side,
    );
    let points = before;
    for (const event of events.slice(Math.max(0, used))) {
      if (event.type === "squadHit" && event.damage > 0)
        points += sideOf(event.squad) === side && sideOf(event.target) !== side ? 1 : 0;
      else if (event.type === "squadRouted" && sideOf(event.squad) === otherSide(side)) points += def.rout;
    }
    points = Math.min(points, def.full);
    if (points === before) continue;
    after = { ...after, morale: { ...after.morale, [side]: points } };
    if (points === def.full) full.push({ type: "moraleFull", side });
  }
  return full.length > 0 ? { battle: after, events: [...events, ...full] } : { battle: after, events };
}
