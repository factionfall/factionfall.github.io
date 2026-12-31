// Dolls (GAME_DESIGN §6): whoever stands beside one can prick it, and whoever is nearest to it feels that, friend or foe, however far
// away they are. So what counts is who has been pushed where before.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { distance, type Hex, hexKey } from "../hex.ts";
import { hurt, routed } from "./effects.ts";
import { type BattleState, isStanding, type Side, type Squad } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/** Without whoever holds the needle. Of those who are equally near it is an enemy of theirs. */
export function feltBy(
  { squads }: Pick<BattleState, "squads">,
  doll: Hex,
  { id, side }: { readonly id: string; readonly side: Side },
): Squad | null {
  const away = (one: Squad) => 2 * distance(one.hex, doll) + (one.side === side ? 1 : 0);
  return (
    squads.filter((one) => one.id !== id && isStanding(one)).sort((a, b) => away(a) - away(b))[0] ?? null
  );
}

export function prick(
  before: BattleState,
  squad: Squad,
  { obstacle, hex, pricks }: { obstacle: string; hex: Hex; pricks: NonNullable<ObstacleDef["pricks"]> },
): Step | RuleError {
  const target = feltBy(before, hex, squad);
  if (!target) return "noEffect";
  const { harm, leaves } = pricks;
  const { [hexKey(hex)]: _, ...others } = before.obstacles;
  const obstacles = leaves === undefined ? others : { ...others, [hexKey(hex)]: leaves };
  const { battle, loss } = hurt({ ...before, obstacles }, target.id, harm);
  return {
    battle,
    events: [
      { type: "dollPricked", squad: squad.id, target: target.id, obstacle, hex, leaves: leaves ?? null },
      { type: "squadHarmed", squad: target.id, terrain: null, by: obstacle, ...loss },
      ...routed(loss.health, target.id),
    ],
  };
}
