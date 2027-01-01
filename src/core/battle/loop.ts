// Boomerangs (GAME_DESIGN §6): whoever stands beside the rack can throw one over it. It flies a triangle, always clockwise, and comes back to
// the rack. Everybody on its way is hit, friend and foe, but nobody inside the triangle. So it reaches whoever hides behind somebody.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { DIRECTIONS, type Hex, hexKey } from "../hex.ts";
import type { Rules } from "../rules.ts";
import { burstDamageOf } from "./attack.ts";
import { explode, stepFrom } from "./explode.ts";
import type { Luck } from "./luck.ts";
import { type BattleState, heightAt, type Squad } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Rack = {
  readonly obstacle: string;
  readonly hex: Hex;
  readonly loops: NonNullable<ObstacleDef["loops"]>;
};

/** Without the rack itself. Out over the edge and back again is fine, but the first thing in its way or higher ground ends it. */
export function loopFrom(
  battle: Pick<BattleState, "board" | "obstacles">,
  from: Hex,
  rack: Hex,
  side: number,
): Hex[] {
  const { q, r } = stepFrom(from, rack);
  const first = DIRECTIONS.findIndex((step) => step.q === q && step.r === r);
  const path: Hex[] = [];
  let at = rack;
  for (let step = 0; step < 3 * side - 1; step++) {
    // Two of DIRECTIONS back are a third of a turn, clockwise
    const way = DIRECTIONS[(first + 6 - 2 * Math.floor(step / side)) % 6] as Hex;
    at = { q: at.q + way.q, r: at.r + way.r };
    const field = battle.board[hexKey(at)];
    if (field && field.height > heightAt(battle as BattleState, rack)) break;
    path.push(at);
    if (battle.obstacles[hexKey(at)] !== undefined) break;
  }
  return path;
}

export function loop(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  { obstacle, hex, loops }: Rack,
  luck: Luck,
): Step | RuleError {
  const hexes = loopFrom(before, squad.hex, hex, loops.side);
  const damage = (other: Squad) => burstDamageOf(rules, before, other, loops.attack);
  const hit = explode(rules, before, squad, { hexes, damage, way: stepFrom(squad.hex, hex) }, luck);
  if (hit.events.length === 0) return "noEffect";
  return {
    battle: hit.battle,
    events: [{ type: "boomerangThrown", squad: squad.id, obstacle, hex, hexes }, ...hit.events],
  };
}
