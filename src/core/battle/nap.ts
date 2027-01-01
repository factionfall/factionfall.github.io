// Beds (GAME_DESIGN §6): whoever stands beside one and is hurt can lie down instead of attacking. That heals a lot, but they
// sleep through their next turn. Nobody lies down twice without having been awake in between.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { type Hex, hexKey } from "../hex.ts";
import { type Rules, unitDef } from "../rules.ts";
import { type BattleState, changeSquad, type Squad } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Bed = {
  readonly obstacle: string;
  readonly hex: Hex;
  readonly naps: NonNullable<ObstacleDef["naps"]>;
};

/** Also for the display, which knows only the event. */
export function afterBedding(
  battle: BattleState,
  { hex, leaves }: Pick<Extract<BattleEvent, { type: "bedUsed" }>, "hex" | "leaves">,
): BattleState {
  return { ...battle, obstacles: { ...battle.obstacles, [hexKey(hex)]: leaves } };
}

export function nap(
  rules: Rules,
  before: BattleState,
  { id, unit, health: hurt, stun }: Squad,
  { obstacle, hex, naps }: Bed,
): Step | RuleError {
  const health = Math.min(unitDef(rules, unit).health, hurt + naps.heals);
  if (health <= hurt || stun) return "noEffect";
  const { leaves } = naps;
  // Also whoever is steady: they have chosen it themselves
  const battle = changeSquad(afterBedding(before, { hex, leaves }), id, { health, stun: "coming" });
  return {
    battle,
    events: [
      { type: "bedUsed", squad: id, obstacle, hex, leaves },
      { type: "squadHealed", squad: id, target: id, amount: health - hurt, health },
      { type: "squadStunned", squad: id, target: id },
    ],
  };
}
