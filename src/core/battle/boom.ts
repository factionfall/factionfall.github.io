// Gongs (GAME_DESIGN §6): whoever stands beside one can strike it instead of an enemy. Its sound pushes everybody around away from it,
// friend and foe, but not whoever strikes it. Whoever defends holds their ground, as against the wind. Lodestones are the same the
// other way round: everybody comes closer.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { distance, type Hex, hexKey, line } from "../hex.ts";
import type { Rules } from "../rules.ts";
import { letGo } from "./avalanche.ts";
import { moveAlong, wayFrom } from "./shove.ts";
import { type BattleState, findSquad, isStanding, type Squad } from "./state.ts";
import { holdsOut } from "./wind.ts";

export type BoomDef = NonNullable<ObstacleDef["booms"]>;
type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

export function sound(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  { obstacle, hex, booms }: { obstacle: string; hex: Hex; booms: BoomDef },
): Step | RuleError {
  const { radius, force, leaves, pulls = false } = booms;
  const near = before.squads
    .filter((other) => other.id !== squad.id && isStanding(other) && distance(other.hex, hex) <= radius)
    // Whoever goes first makes room for the others: the outermost, or whoever is closest to where all are drawn
    .sort((a, b) => (distance(b.hex, hex) - distance(a.hex, hex)) * (pulls ? -1 : 1));
  const sounded = { squad: squad.id, obstacle, hex, radius, leaves, ...(pulls && { pulls }) };
  let battle = afterBoom(before, sounded);
  const events: BattleEvent[] = [];
  for (const { id } of near) {
    const target = findSquad(battle, id);
    if (!target || !isStanding(target) || holdsOut(rules, target)) continue;
    const way = pulls ? line(target.hex, hex).slice(1) : wayFrom(hex, target.hex, force);
    const moved = moveAlong(rules, battle, target, way, force);
    if (!moved) continue;
    battle = moved.battle;
    if (moved.path.length > 1) events.push({ type: "squadCarried", squad: id, path: moved.path });
    events.push(...moved.events);
  }
  // A lodestone only hums
  if (!pulls) {
    const heard = Object.values(before.board).flatMap((field) =>
      distance(field.hex, hex) <= radius ? [field.hex] : [],
    );
    const slid = letGo(rules, battle, heard);
    battle = slid.battle;
    events.push(...slid.events);
  }
  if (events.length === 0) return "noEffect";
  return { battle, events: [{ type: "boomSounded", ...sounded }, ...events] };
}

/** It can be struck once less. Also for the display, which knows only the event. */
export const afterBoom = (
  battle: BattleState,
  { hex, leaves }: Pick<Extract<BattleEvent, { type: "boomSounded" }>, "hex" | "leaves">,
): BattleState => ({ ...battle, obstacles: { ...battle.obstacles, [hexKey(hex)]: leaves } });
