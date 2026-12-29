// Beams of light and mirrors (GAME_DESIGN §6). Where a beam goes follows from what stands on the board, so nothing of it is kept. Everybody
// sees whom it will burn at the end of the round, and a mirror that is turned throws it somewhere else at once.
import type { BattleEvent, RuleError } from "../commands.ts";
import { DIRECTIONS, type Hex, hexKey, sameHex } from "../hex.ts";
import { obstacleDef, type Rules } from "../rules.ts";
import { hurt, routed } from "./effects.ts";
import { type BattleState, isStanding, type Squad } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Lit = Pick<BattleState, "board" | "obstacles">;

export type Ray = {
  /** The obstacle that it comes from. */
  readonly obstacle: string;
  readonly harm: number;
  readonly from: Hex;
  /** All hexes behind that, those of mirrors as well. */
  readonly way: readonly Hex[];
};

export function raysOf(rules: Rules, { board, obstacles }: Lit): readonly Ray[] {
  return Object.entries(obstacles).flatMap(([key, obstacle]) => {
    const { shines } = obstacleDef(rules, obstacle);
    const start = board[key as keyof typeof board];
    if (!shines || !start) return [];
    const way: Hex[] = [];
    let to = shines.to;
    let at = start.hex;
    // Ends always: a beam that came by the same hex in the same direction twice would have done so from the beginning
    while (true) {
      const { q, r } = DIRECTIONS[to] as Hex;
      const field = board[hexKey({ q: at.q + q, r: at.r + r })];
      if (!field || field.height > start.height) break;
      at = field.hex;
      const there = obstacles[hexKey(at)];
      const mirror = there === undefined ? undefined : obstacleDef(rules, there).mirrors;
      if (there !== undefined && !mirror) break;
      way.push(at);
      if (mirror) to = (mirror.axis - to + 6) % 6;
    }
    return [{ obstacle, harm: shines.harm, from: start.hex, way }];
  });
}

/** Everybody on these hexes, friend and foe. Armour does not help, a shield does. */
function burnt(before: BattleState, rays: readonly Pick<Ray, "obstacle" | "harm" | "way">[]): Step {
  let battle = before;
  const events: BattleEvent[] = [];
  for (const { obstacle, harm, way } of rays)
    for (const { id, hex } of battle.squads.filter(isStanding)) {
      if (!way.some((one) => sameHex(one, hex))) continue;
      const hit = hurt(battle, id, harm);
      battle = hit.battle;
      events.push(
        { type: "squadHarmed", squad: id, terrain: null, by: obstacle, ...hit.loss },
        ...routed(hit.loss.health, id),
      );
    }
  return { battle, events };
}

/** A round has begun: whoever has stayed in the light is burnt. */
export function shine(rules: Rules, battle: BattleState): Step {
  const rays = raysOf(rules, battle);
  const after = burnt(battle, rays);
  if (after.events.length === 0) return after;
  return {
    ...after,
    events: [{ type: "lightShone", hexes: rays.flatMap(({ way }) => way) }, ...after.events],
  };
}

export function turnMirror(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  { obstacle, hex, leaves }: { obstacle: string; hex: Hex; leaves: string },
): Step | RuleError {
  const battle = { ...before, obstacles: { ...before.obstacles, [hexKey(hex)]: leaves } };
  const behind = raysOf(rules, battle).flatMap((ray) => {
    const place = ray.way.findIndex((one) => sameHex(one, hex));
    return place < 0 ? [] : [{ ...ray, way: ray.way.slice(place + 1) }];
  });
  // In the dark it would only be a turn lost
  if (behind.length === 0) return "noEffect";
  const hexes = behind.flatMap(({ way }) => way);
  const after = burnt(battle, behind);
  return {
    battle: after.battle,
    events: [{ type: "mirrorTurned", squad: squad.id, obstacle, hex, leaves, hexes }, ...after.events],
  };
}
