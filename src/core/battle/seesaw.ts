// Seesaws (GAME_DESIGN §6): two hexes that belong together. Whoever comes to rest on one end, by themselves or not, throws whoever stands
// on the other through the air, straight away from them.
import type { BattleEvent } from "../commands.ts";
import { CLIFF } from "../ground.ts";
import { type Hex, hexKey, neighbours, sameHex } from "../hex.ts";
import { moveCostOf, type Rules, terrainDef, unitDef } from "../rules.ts";
import { canLand, landed, plunge } from "./shove.ts";
import { type BattleState, changeSquad, heightAt, isStanding, type SquadId } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/** The other end of the seesaw on this hex. Null: there is none. */
export function otherEnd(rules: Rules, { board }: BattleState, hex: Hex): Hex | null {
  const terrain = board[hexKey(hex)]?.terrain;
  if (terrain === undefined || !terrainDef(rules, terrain).tosses) return null;
  return neighbours(hex).find((next) => board[hexKey(next)]?.terrain === terrain) ?? null;
}

/** Whoever flies tosses nobody where they land: two seesaws could go on forever. */
export function toss(rules: Rules, before: BattleState, by: SquadId, hex: Hex): Step {
  const none = { battle: before, events: [] };
  const from = otherEnd(rules, before, hex);
  const far = terrainDef(rules, before.board[hexKey(hex)]?.terrain ?? "").tosses ?? 0;
  const target = from && before.squads.find((one) => isStanding(one) && sameHex(one.hex, from));
  // To defend does not help, as with a geyser: whoever waits there for somebody has always defended, and nothing would ever happen
  if (!target || target.id === by || unitDef(rules, target.unit).steady) return none;
  for (let steps = far; steps > 0; steps--) {
    const to = { q: from.q + (from.q - hex.q) * steps, r: from.r + (from.r - hex.r) * steps };
    const field = before.board[hexKey(to)];
    if (!field || !canLand(rules, before, target, from, field)) continue;
    const lost = moveCostOf(rules, target.unit, field.terrain) === null;
    const tossed: BattleEvent = { type: "squadTossed", squad: target.id, by, from, to, lost };
    const drop = heightAt(before, from) - field.height;
    const after = lost
      ? plunge(before, target, to)
      : landed(
          rules,
          changeSquad(before, target.id, { hex: to }),
          target.id,
          drop >= CLIFF ? drop : 0,
          false,
        );
    return { battle: after.battle, events: [tossed, ...after.events] };
  }
  return none;
}
