// Trading stones (GAME_DESIGN §6): whoever stands beside one can trade places with the first one who stands behind it, in a straight line
// from them, friend or foe. Nothing in between helps. Whoever defends or is steady stays, as with everything that moves somebody.
import type { BattleEvent, RuleError } from "../commands.ts";
import { type Hex, hexKey } from "../hex.ts";
import { moveCostOf, type Rules } from "../rules.ts";
import { landed } from "./shove.ts";
import { type BattleState, changeSquad, findSquad, isBarred, isStanding, type Squad } from "./state.ts";
import { holdsOut } from "./wind.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/** The first one behind the stone, up to `reach` hexes from it. */
export function behindStone(
  { squads }: Pick<BattleState, "squads">,
  from: Hex,
  stone: Hex,
  reach: number,
): Squad | null {
  const step = { q: stone.q - from.q, r: stone.r - from.r };
  for (let steps = 1; steps <= reach; steps++) {
    const key = hexKey({ q: stone.q + step.q * steps, r: stone.r + step.r * steps });
    const other = squads.find((one) => isStanding(one) && hexKey(one.hex) === key);
    if (other) return other;
  }
  return null;
}

/** Also for the display, which knows only the event. */
export const afterSwap = (
  battle: BattleState,
  { squad, target, from, to }: Omit<Extract<BattleEvent, { type: "squadsSwapped" }>, "type">,
): BattleState => changeSquad(changeSquad(battle, squad, { hex: to }), target, { hex: from });

export function swap(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  { obstacle, hex, reach }: { obstacle: string; hex: Hex; reach: number },
): Step | RuleError {
  const other = behindStone(before, squad.hex, hex, reach);
  if (!other) return "noEffect";
  if (holdsOut(rules, other)) return "steady";
  const canStand = ({ unit, side }: Squad, on: Hex) =>
    moveCostOf(rules, unit, before.board[hexKey(on)]?.terrain ?? "") !== null &&
    !isBarred(before, side, hexKey(on));
  if (!canStand(squad, other.hex) || !canStand(other, squad.hex)) return "noRoom";
  const swapped = {
    ...({ type: "squadsSwapped", squad: squad.id, target: other.id, obstacle, hex } as const),
    ...{ from: squad.hex, to: other.hex },
  };
  let battle = afterSwap(before, swapped);
  const events: BattleEvent[] = [swapped];
  // Whoever has been fetched meets what waits there first
  for (const [id, on] of [
    [other.id, squad.hex],
    [squad.id, other.hex],
  ] as const) {
    const now = findSquad(battle, id);
    // The first one may have set something off that has moved or routed the second one
    if (!now || !isStanding(now) || hexKey(now.hex) !== hexKey(on)) continue;
    const after = landed(rules, battle, id, 0);
    battle = after.battle;
    events.push(...after.events);
  }
  return { battle, events };
}
