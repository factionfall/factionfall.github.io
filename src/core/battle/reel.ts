// Fishing rods (GAME_DESIGN §6): whoever stands beside one can cast it over the rod. The first one in that line is on the hook and is
// pulled up to the rod, friend or foe. It hurts nobody, but what lies on the way does: so it fetches an archer, or drops a knight into a hole.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { type Hex, hexKey, sameHex } from "../hex.ts";
import type { Rules } from "../rules.ts";
import { boltPath } from "./engine.ts";
import { moveAlong } from "./shove.ts";
import { type BattleState, isStanding, type Squad } from "./state.ts";
import { holdsOut } from "./wind.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Rod = {
  readonly obstacle: string;
  readonly hex: Hex;
  readonly reels: NonNullable<ObstacleDef["reels"]>;
};

/** Also for the display, which knows only the event. */
export const afterCasting = (
  battle: BattleState,
  { hex, leaves }: Pick<Extract<BattleEvent, { type: "hookCast" }>, "hex" | "leaves">,
): BattleState => ({ ...battle, obstacles: { ...battle.obstacles, [hexKey(hex)]: leaves } });

export function reel(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  { obstacle, hex, reels }: Rod,
): Step | RuleError {
  const { reach, leaves } = reels;
  const line = boltPath(before, squad.hex, hex, { reach, attack: 0, leaves });
  const caught = ({ hex: on }: Squad) => line.findIndex((one) => sameHex(one, on));
  const [target] = before.squads
    .filter((one) => isStanding(one) && caught(one) >= 0)
    .sort((one, other) => caught(one) - caught(other));
  if (!target) return "noEffect";
  // They hold on to the ground, and the line would only snap
  if (holdsOut(rules, target)) return "noEffect";
  const way = line.slice(0, caught(target)).reverse();
  const moved = moveAlong(rules, afterCasting(before, { hex, leaves }), target, way, way.length);
  if (!moved || (moved.path.length < 2 && moved.events.length === 0)) return "noEffect";
  const cast = { type: "hookCast", squad: squad.id, obstacle, hex, to: target.hex, leaves } as const;
  const events: BattleEvent[] = [cast];
  if (moved.path.length > 1) events.push({ type: "squadCarried", squad: target.id, path: moved.path });
  return { battle: moved.battle, events: [...events, ...moved.events] };
}
