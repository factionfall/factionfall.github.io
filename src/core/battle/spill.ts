// Wash tubs (GAME_DESIGN §6): whoever stands beside one can tip it over. The water shoots straight away from them, washes along whoever
// stands there, friend and foe, and leaves ground on which everybody slides, for the rest of the battle.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { distance, type Hex, hexKey } from "../hex.ts";
import type { Rules } from "../rules.ts";
import { boltPath } from "./engine.ts";
import { coverGround } from "./freeze.ts";
import { moveAlong, wayFrom } from "./shove.ts";
import { type BattleState, isStanding, type Squad } from "./state.ts";
import { holdsOut } from "./wind.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Tub = {
  readonly obstacle: string;
  readonly hex: Hex;
  readonly spills: NonNullable<ObstacleDef["spills"]>;
};

/** Also for the display, which knows only the event. */
export function afterSpilling(battle: BattleState, { hex }: { readonly hex: Hex }): BattleState {
  const { [hexKey(hex)]: _, ...obstacles } = battle.obstacles;
  return { ...battle, obstacles };
}

export function spill(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  { obstacle, hex, spills }: Tub,
): Step | RuleError {
  const hexes = boltPath(before, squad.hex, hex, { ...spills, attack: 0, leaves: obstacle }).filter(
    (on) => before.obstacles[hexKey(on)] === undefined,
  );
  const covered = coverGround(rules, afterSpilling(before, { hex }), hexes, spills.to);
  let { battle } = covered;
  const moves: BattleEvent[] = [];
  const reached = new Set(hexes.map(hexKey));
  // Whoever is furthest away first, so that nobody is in the way only because they come later
  const caught = before.squads
    .filter((one) => isStanding(one) && reached.has(hexKey(one.hex)) && !holdsOut(rules, one))
    .sort((a, b) => distance(b.hex, hex) - distance(a.hex, hex));
  for (const one of caught) {
    // One hex by itself, and the wet ground does the rest
    const moved = moveAlong(rules, battle, one, wayFrom(hex, one.hex, 1), 1);
    if (!moved) continue;
    battle = moved.battle;
    if (moved.path.length > 1) moves.push({ type: "squadCarried", squad: one.id, path: moved.path });
    moves.push(...moved.events);
  }
  if (covered.events.length === 0 && moves.length === 0) return "noEffect";
  const spilled = { type: "tubSpilled", squad: squad.id, obstacle, hex, hexes } as const;
  return { battle, events: [spilled, ...covered.events, ...moves] };
}
