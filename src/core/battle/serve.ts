// Totems (GAME_DESIGN §6): a banner that serves a side, that of whoever has touched it last. Whom it serves is which obstacle stands
// there, so nothing more has to be kept.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { distance, type Hex, type HexKey, hexFrom, hexKey } from "../hex.ts";
import { obstacleDef, type Rules } from "../rules.ts";
import type { BattleState, Side, Squad } from "./state.ts";

type Obstacles = BattleState["obstacles"];
type Serving = { readonly hex: Hex; readonly side: Side; readonly radius: number; readonly rallies: number };

/** The AI asks for each blow it thinks about, and obstacles change seldom. */
const known = new WeakMap<Obstacles, readonly Serving[]>();

function servingIn(rules: Rules, obstacles: Obstacles): readonly Serving[] {
  const before = known.get(obstacles);
  if (before) return before;
  const serving = Object.entries(obstacles).flatMap(([key, id]) => {
    const { serves } = obstacleDef(rules, id);
    return serves?.side ? [{ ...serves, side: serves.side, hex: hexFrom(key as HexKey) }] : [];
  });
  known.set(obstacles, serving);
  return serving;
}

/** Percent more damage for this side on this hex. Several do no more than the best of them. */
export const servedAt = (rules: Rules, { obstacles }: Pick<BattleState, "obstacles">, hex: Hex, side: Side) =>
  servingIn(rules, obstacles).reduce(
    (most, one) =>
      one.side === side && distance(one.hex, hex) <= one.radius ? Math.max(most, one.rallies) : most,
    0,
  );

export function claim(
  before: BattleState,
  { id: squad, side }: Squad,
  { obstacle, hex, serves }: { obstacle: string; hex: Hex; serves: NonNullable<ObstacleDef["serves"]> },
): { readonly battle: BattleState; readonly events: readonly BattleEvent[] } | RuleError {
  if (serves.side === side) return "noEffect";
  const leaves = serves.turns[side];
  return {
    battle: { ...before, obstacles: { ...before.obstacles, [hexKey(hex)]: leaves } },
    events: [{ type: "totemTurned", squad, obstacle, hex, leaves, side }],
  };
}
