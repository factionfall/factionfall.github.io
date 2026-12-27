// Banners (GAME_DESIGN §6): whoever stands beside one strikes harder, whatever side they are on. Nobody owns it: what counts is
// who stands there.
import { type Hex, type HexKey, hexFrom, hexKey, neighbours } from "../hex.ts";
import { obstacleDef, type Rules } from "../rules.ts";
import type { BattleState } from "./state.ts";

type Obstacles = BattleState["obstacles"];

/** The AI asks for each blow it thinks about, and obstacles change seldom. */
const known = new WeakMap<Obstacles, ReadonlyMap<HexKey, number>>();

/** Percent more damage for whoever stands on each hex. Two banners do no more than the better one. */
export function rallied(rules: Rules, obstacles: Obstacles): ReadonlyMap<HexKey, number> {
  const before = known.get(obstacles);
  if (before) return before;
  const percents = new Map<HexKey, number>();
  for (const [key, id] of Object.entries(obstacles)) {
    const { rallies } = obstacleDef(rules, id);
    if (!rallies) continue;
    for (const hex of neighbours(hexFrom(key as HexKey)))
      percents.set(hexKey(hex), Math.max(rallies, percents.get(hexKey(hex)) ?? 0));
  }
  known.set(obstacles, percents);
  return percents;
}

export const rallyAt = (rules: Rules, { obstacles }: Pick<BattleState, "obstacles">, hex: Hex): number =>
  rallied(rules, obstacles).get(hexKey(hex)) ?? 0;
