// Hourglasses (GAME_DESIGN §6): whoever stands beside one can turn it instead of attacking, and from then on the slowest act first, or
// the fastest again. That counts at once, for the rest of this round as well. Nothing of it is kept: how the glasses stand says it all.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent } from "../commands.ts";
import { type Hex, hexKey } from "../hex.ts";
import type { Rules } from "../rules.ts";
import { isBackwards } from "./order.ts";
import type { BattleState, Squad } from "./state.ts";

export function turnGlass(
  rules: Rules,
  before: BattleState,
  { id: squad }: Squad,
  { obstacle, hex, sands }: { obstacle: string; hex: Hex; sands: NonNullable<ObstacleDef["sands"]> },
): { readonly battle: BattleState; readonly events: readonly BattleEvent[] } {
  const { leaves } = sands;
  const obstacles = { ...before.obstacles, [hexKey(hex)]: leaves };
  const backwards = isBackwards(rules, obstacles);
  return {
    battle: { ...before, obstacles },
    events: [{ type: "glassTurned", squad, obstacle, hex, leaves, backwards }],
  };
}
