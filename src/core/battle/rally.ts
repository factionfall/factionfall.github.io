// What does something for whoever stands beside it, whatever side they are on (GAME_DESIGN §6): banners, and whatever heals. Nobody
// owns it: what counts is who stands there.
import { type Hex, type HexKey, hexFrom, hexKey, neighbours } from "../hex.ts";
import { obstacleDef, type Rules } from "../rules.ts";
import type { BattleState } from "./state.ts";

type Obstacles = BattleState["obstacles"];
type Gift = "rallies" | "soothes";
type Reached = Readonly<Record<Gift, ReadonlyMap<HexKey, number>>>;

/** The AI asks for each blow it thinks about, and obstacles change seldom. */
const known = new WeakMap<Obstacles, Reached>();

/** For each hex the most that anything beside it does: two of them do no more than the better one. */
function reachedBy(rules: Rules, obstacles: Obstacles): Reached {
  const before = known.get(obstacles);
  if (before) return before;
  const reached = { rallies: new Map<HexKey, number>(), soothes: new Map<HexKey, number>() };
  for (const [key, id] of Object.entries(obstacles)) {
    const def = obstacleDef(rules, id);
    for (const gift of ["rallies", "soothes"] as const) {
      const amount = def[gift];
      if (!amount) continue;
      for (const hex of neighbours(hexFrom(key as HexKey)))
        reached[gift].set(hexKey(hex), Math.max(amount, reached[gift].get(hexKey(hex)) ?? 0));
    }
  }
  known.set(obstacles, reached);
  return reached;
}

type Standing = Pick<BattleState, "obstacles">;

/** Percent more damage for whoever stands here. */
export const rallyAt = (rules: Rules, { obstacles }: Standing, hex: Hex): number =>
  reachedBy(rules, obstacles).rallies.get(hexKey(hex)) ?? 0;

/** Health for whoever ends a turn here. */
export const soothedAt = (rules: Rules, { obstacles }: Standing, hex: Hex): number =>
  reachedBy(rules, obstacles).soothes.get(hexKey(hex)) ?? 0;
