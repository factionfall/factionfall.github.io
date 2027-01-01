// Pots with something very hot in them (GAME_DESIGN §6): whoever stands beside one can eat from it instead of attacking. Their next
// attacks burn, past any armour. So it is worth a turn while nobody is near, and against whoever is well armoured.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { type Hex, hexKey } from "../hex.ts";
import { type BattleState, changeSquad, type Squad } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Pot = {
  readonly obstacle: string;
  readonly hex: Hex;
  readonly spices: NonNullable<ObstacleDef["spices"]>;
};

/** Also for the display, which knows only the event. */
export const afterTasting = (
  battle: BattleState,
  { hex, leaves }: Pick<Extract<BattleEvent, { type: "potTasted" }>, "hex" | "leaves">,
): BattleState => ({ ...battle, obstacles: { ...battle.obstacles, [hexKey(hex)]: leaves } });

export function spice(
  before: BattleState,
  { id, weapon: old }: Squad,
  { obstacle, hex, spices }: Pot,
): Step | RuleError {
  const { attacks, harm, leaves } = spices;
  // As with the fire of a mage: nobody burns twice, and nothing better is given away
  if (old && old.harm >= harm && old.attacks >= attacks) return "noEffect";
  const weapon = { attacks, harm };
  return {
    battle: changeSquad(afterTasting(before, { hex, leaves }), id, { weapon }),
    events: [
      { type: "potTasted", squad: id, obstacle, hex, leaves },
      { type: "weaponImbued", squad: id, target: id, ...weapon },
    ],
  };
}
