// Cream cakes (GAME_DESIGN §6): whoever stands beside the stand can throw one over it. The first one in that line has it in the face and
// sees nothing for a turn. It hurts nobody, so it is worth as much as the turn that is lost.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { type Hex, hexKey, sameHex } from "../hex.ts";
import type { Rules } from "../rules.ts";
import { boltPath } from "./engine.ts";
import { type BattleState, isStanding, type Squad } from "./state.ts";
import { stun } from "./stun.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Stand = {
  readonly obstacle: string;
  readonly hex: Hex;
  readonly pelts: NonNullable<ObstacleDef["pelts"]>;
};

/** Also for the display, which knows only the event. */
export const afterPelting = (
  battle: BattleState,
  { hex, leaves }: Pick<Extract<BattleEvent, { type: "cakeThrown" }>, "hex" | "leaves">,
): BattleState => ({ ...battle, obstacles: { ...battle.obstacles, [hexKey(hex)]: leaves } });

export function pelt(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  { obstacle, hex, pelts }: Stand,
): Step | RuleError {
  // Ends at whatever stands in the way, and nobody can stand there as well
  const target = boltPath(before, squad.hex, hex, { ...pelts, attack: 0 })
    .flatMap((on) => before.squads.filter((one) => isStanding(one) && sameHex(one.hex, on)))
    .at(0);
  if (!target) return "noEffect";
  const { leaves } = pelts;
  const hit = stun(rules, afterPelting(before, { hex, leaves }), squad, target);
  if (typeof hit === "string") return hit;
  const thrown = { type: "cakeThrown", squad: squad.id, obstacle, hex, to: target.hex, leaves } as const;
  return { battle: hit.battle, events: [thrown, ...hit.events] };
}
