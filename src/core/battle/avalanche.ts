// Avalanches (GAME_DESIGN §6): snow on a slope that comes down as soon as something loud happens close by. It takes along whoever is in its
// way, friend and foe, and what was firm ground below it is deep snow afterwards. Which way it goes everybody can see beforehand.
import type { TerrainDef } from "../../story/types.ts";
import type { BattleEvent } from "../commands.ts";
import { DIRECTIONS, type Hex, hexKey, neighbours } from "../hex.ts";
import type { Field } from "../map.ts";
import { isAfloat, type Rules, terrainDef } from "../rules.ts";
import { afterFlood } from "./beds.ts";
import { hurt, routed } from "./effects.ts";
import type { Changed } from "./rhythm.ts";
import { moveAlong } from "./shove.ts";
import { type BattleState, findSquad, isStanding, type Squad } from "./state.ts";
import { holdsOut } from "./wind.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Slips = NonNullable<TerrainDef["slips"]>;
type Board = Pick<BattleState, "board" | "obstacles">;

const slipsAt = (rules: Rules, { board }: Board, hex: Hex): Slips | undefined => {
  const field = board[hexKey(hex)];
  return field && terrainDef(rules, field.terrain).slips;
};
const onFrom = ({ q, r }: Hex, to: number, steps = 1): Hex => {
  const way = DIRECTIONS[to] as Hex;
  return { q: q + way.q * steps, r: r + way.r * steps };
};

/** The slopes that hear a noise on one of these hexes: on it or beside it, and with each all that hangs together with it. */
function slopesNear(rules: Rules, battle: Board, loud: readonly Hex[]): readonly (readonly Hex[])[] {
  const seen = new Set<string>();
  const slopes: Hex[][] = [];
  for (const start of loud.flatMap((hex) => [hex, ...neighbours(hex)])) {
    const slips = slipsAt(rules, battle, start);
    if (!slips || seen.has(hexKey(start))) continue;
    seen.add(hexKey(start));
    const slope = [start];
    // Grows while it is walked through
    for (const hex of slope)
      for (const next of neighbours(hex)) {
        if (seen.has(hexKey(next)) || slipsAt(rules, battle, next)?.to !== slips.to) continue;
        seen.add(hexKey(next));
        slope.push(next);
      }
    slopes.push(slope);
  }
  return slopes;
}

/** Where the snow of a slope comes to rest, up to the first hex that lies higher or on which nobody can stand. */
export function runOf(rules: Rules, { board }: Board, slope: readonly Hex[]): readonly Hex[] {
  const own = new Set(slope.map(hexKey));
  const run = new Map<string, Hex>();
  for (const hex of slope) {
    const { to = 0, distance = 0 } = slipsAt(rules, { board, obstacles: {} }, hex) ?? {};
    let at: Field | undefined = board[hexKey(hex)];
    for (let left = distance; left > 0 && at; ) {
      const next: Field | undefined = board[hexKey(onFrom(at.hex, to))];
      if (!next || next.height > at.height || terrainDef(rules, next.terrain).moveCost === null) break;
      if (!own.has(hexKey(next.hex))) {
        run.set(hexKey(next.hex), next.hex);
        left--;
      }
      at = next;
    }
  }
  return [...run.values()];
}

/** Everything that comes down when it gets loud on these hexes. */
export function letGo(rules: Rules, before: BattleState, loud: readonly Hex[]): Step {
  let battle = before;
  const events: BattleEvent[] = [];
  for (const slope of slopesNear(rules, before, loud)) {
    const slips = slope[0] && slipsAt(rules, battle, slope[0]);
    if (!slips) continue;
    const after = slide(rules, battle, slope, slips);
    battle = after.battle;
    events.push(...after.events);
  }
  return { battle, events };
}

function slide(rules: Rules, before: BattleState, slope: readonly Hex[], slips: Slips): Step {
  const { to, harm, leaves, buries } = slips;
  const run = runOf(rules, before, slope);
  const covered = run.filter((hex) => {
    const def = terrainDef(rules, before.board[hexKey(hex)]?.terrain ?? "");
    return !def.leads && !isAfloat(def) && before.obstacles[hexKey(hex)] === undefined;
  });
  const changed: Changed = [
    ...slope.map((hex) => ({ hex, to: leaves })),
    ...covered.map((hex) => ({ hex, to: buries })),
  ];
  const slid = { type: "snowSlid", changed } as const;
  let battle = afterFlood(before, slid);
  const events: BattleEvent[] = [slid];
  const swept = new Set([...slope, ...run].map(hexKey));
  // Whoever is furthest down first, so that nobody is in the way of those behind only because they come later
  const { q, r } = DIRECTIONS[to] as Hex;
  const ahead = ({ hex }: Squad) => 2 * (hex.q * q + hex.r * r) + hex.q * r + hex.r * q;
  const caught = before.squads
    .filter((squad) => isStanding(squad) && swept.has(hexKey(squad.hex)))
    .sort((a, b) => ahead(b) - ahead(a));
  for (const { id } of caught) {
    const hit = hurt(battle, id, harm);
    battle = hit.battle;
    events.push(
      { type: "squadHarmed", squad: id, terrain: buries, ...hit.loss },
      ...routed(hit.loss.health, id),
    );
  }
  for (const { id, hex } of caught) {
    const squad = findSquad(battle, id);
    if (!squad || !isStanding(squad) || holdsOut(rules, squad)) continue;
    // As far as the snow goes, and with it over an edge if there is one
    let force = 0;
    while (swept.has(hexKey(onFrom(hex, to, force + 1)))) force++;
    const beyond = battle.board[hexKey(onFrom(hex, to, force + 1))];
    if (beyond && terrainDef(rules, beyond.terrain).chasm) force++;
    if (force === 0) continue;
    const way = Array.from({ length: force }, (_, index) => onFrom(hex, to, index + 1));
    const moved = moveAlong(rules, battle, squad, way, force);
    if (!moved) continue;
    battle = moved.battle;
    if (moved.path.length > 1) events.push({ type: "squadCarried", squad: id, path: moved.path });
    events.push(...moved.events);
  }
  return { battle, events };
}
