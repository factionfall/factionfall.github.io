// Cannons (GAME_DESIGN §6): whoever stands beside one can climb in, and it throws them straight on over itself and over everything
// behind it. Where they come down everybody around them is hit, friend and foe. So where one stands is what one aims with.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { type Hex, hexKey, sameHex } from "../hex.ts";
import { moveCostOf, type Rules } from "../rules.ts";
import { burstDamageOf } from "./attack.ts";
import { explode, hexesAround } from "./explode.ts";
import type { Luck } from "./luck.ts";
import { canLand, landed } from "./shove.ts";
import { type BattleState, changeSquad, findSquad, heightAt, isStanding, type Squad } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Cannon = {
  readonly obstacle: string;
  readonly hex: Hex;
  readonly hurls: NonNullable<ObstacleDef["hurls"]>;
};

/** As far behind it as it throws, or else as near to that as there is room. Nobody climbs in to fall into a chasm. */
function landingOf(rules: Rules, battle: BattleState, squad: Squad, { hex, hurls }: Cannon): Hex | null {
  const step = { q: hex.q - squad.hex.q, r: hex.r - squad.hex.r };
  for (let steps = hurls.reach; steps > 0; steps--) {
    const field = battle.board[hexKey({ q: hex.q + step.q * steps, r: hex.r + step.r * steps })];
    if (!field || moveCostOf(rules, squad.unit, field.terrain) === null) continue;
    // From above, so no cliff is too high
    const flat = { ...field, height: Math.min(field.height, heightAt(battle, squad.hex)) };
    if (canLand(rules, battle, squad, squad.hex, flat)) return field.hex;
  }
  return null;
}

/** Also for the display, which knows only the event. */
export const afterHurling = (
  battle: BattleState,
  { squad, hex, to, leaves }: Omit<Extract<BattleEvent, { type: "squadHurled" }>, "type">,
): BattleState => ({
  ...changeSquad(battle, squad, { hex: to }),
  obstacles: { ...battle.obstacles, [hexKey(hex)]: leaves },
});

export function hurl(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  cannon: Cannon,
  luck: Luck,
): Step | RuleError {
  const to = landingOf(rules, before, squad, cannon);
  if (!to) return "noRoom";
  const { obstacle, hex, hurls } = cannon;
  const hexes = hexesAround(before, to, 1).filter((one) => !sameHex(one, to));
  const hurled = {
    ...({ type: "squadHurled", squad: squad.id, obstacle, hex, leaves: hurls.leaves } as const),
    ...{ from: squad.hex, to, hexes },
  };
  const there = afterHurling(before, hurled);
  const damage = (other: Squad) => burstDamageOf(rules, there, other, hurls.attack);
  const hit = explode(rules, there, squad, { hexes, damage, middle: to, shakes: true }, luck);
  const events: BattleEvent[] = [hurled, ...hit.events];
  const now = findSquad(hit.battle, squad.id);
  // A keg beside where they have come down can have thrown them out of the battle
  if (!now || !isStanding(now)) return { battle: hit.battle, events };
  const after = landed(rules, hit.battle, squad.id, 0, false);
  return { battle: after.battle, events: [...events, ...after.events] };
}
