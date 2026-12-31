// How far a kind of unit has to walk until it can hit a target. Every rating asks this many times: hence hexes as
// numbers in flat lists, and a memory for each board. Squads in the way are ignored, they will move on.

import { rangeFrom } from "../../core/battle/attack.ts";
import { DARK, sightAt, sightNow } from "../../core/battle/mist.ts";
import {
  type BattleState,
  findSquad,
  isBarred,
  isStanding,
  type Side,
  type SquadId,
} from "../../core/battle/state.ts";
import { CLIFF, CLIMB } from "../../core/ground.ts";
import { distance, type Hex, type HexKey, hexKey, neighbours } from "../../core/hex.ts";
import { moveCostOf, type Rules, unitDef } from "../../core/rules.ts";

type Board = BattleState["board"];
type Obstacles = BattleState["obstacles"];
type Barriers = BattleState["barriers"];
type Ground = Pick<BattleState, "board" | "barriers" | "obstacles" | "mist" | "round" | "shades">;

/** What a unit is worth in a fight, its strongest way to deal damage at a distance included. */
export type Profile = {
  readonly attack: number;
  readonly armour: number;
  readonly speed: number;
  readonly range: number;
  /** Whether that is an ability, which does not go further from above. */
  readonly thrown: boolean;
  /** Closer than this it cannot use that attack. */
  readonly nearest: number;
  /** Undefined: it gathers no force. */
  readonly charge: ReturnType<typeof unitDef>["charge"];
  readonly drains: number;
  /** Undefined: it does not matter to it who falls. */
  readonly fervour: ReturnType<typeof unitDef>["fervour"];
  /** Percent more on somebody who stands alone. */
  readonly preys: number;
  /** Unhurt. */
  readonly full: number;
};

/** Movement points until the unit could hit `target`, 0 = from where it stands. Both are numbers of hexes. */
export type Way = (from: number, target: number) => number;

export type Distances = {
  readonly profile: (unit: string) => Profile;
  readonly numberOf: (hex: Hex) => number;
  /** For units of `side`: the barriers of the other one stand in their way. */
  readonly on: (ground: Ground, side: Side) => (unit: string) => Way;
  /** The same until the unit stands on that hex itself. */
  readonly walk: (ground: Ground, side: Side) => (unit: string) => Way;
  /** From a squad to the nearest enemy it could hit, 0 also once it is gone or has won. */
  readonly wayOf: (battle: BattleState, squad: SquadId) => number;
};

/** As if it had to touch the hex: `thrown`, so that a height does not add to it. */
const THERE = { range: 0, nearest: 0, thrown: true } as const;
/** For whoever cannot get there at all. Still less when closer, so that it does not wander about. */
const NO_WAY = 50;
const UNKNOWN = 32_767;

type Ways = Readonly<Record<"hit" | "walk", (unit: string) => Way>>;

/** Hexes and heights stay the same during a battle, only the terrain changes. */
type Layout = {
  readonly keys: readonly HexKey[];
  readonly heights: readonly number[];
  readonly next: readonly (readonly number[])[];
  /** From hex to hex as the crow flies, row by row. */
  readonly away: Uint8Array;
};

export function createDistances(rules: Rules, start: Board): Distances {
  const layout = layoutOf(start);
  // Asked for more often than anything else: a sum is much faster than a text
  const placeOf = ({ q, r }: Hex) => q * 4096 + r;
  const numbers = new Map(Object.values(start).map(({ hex }, index) => [placeOf(hex), index]));
  const profile = remember((unit: string) => profileOf(rules, unit));

  // The search changes the same few hexes again and again, each time in a new board
  const byChange = new Map<string, Ways>();
  /** By side and by how far one can see. */
  type BySide = Map<string, Ways>;
  const byBoard = new WeakMap<Board, WeakMap<Barriers, WeakMap<Obstacles, BySide>>>();
  const numberOf = (hex: Hex) => numbers.get(placeOf(hex)) ?? 0;
  const distances: Distances = {
    profile,
    numberOf,
    wayOf(battle, id) {
      const squad = findSquad(battle, id);
      if (!squad || !isStanding(squad)) return 0;
      const way = distances.on(battle, squad.side)(squad.unit);
      const ways = battle.squads
        .filter((other) => other.side !== squad.side && isStanding(other))
        .map(({ hex }) => way(numberOf(squad.hex), numberOf(hex)));
      return ways.length > 0 ? Math.min(...ways) : 0;
    },
    on: (ground, side) => waysOn(ground, side).hit,
    walk: (ground, side) => waysOn(ground, side).walk,
  };
  return distances;

  function waysOn(ground: Ground, side: Side): Ways {
    const { board, barriers, obstacles } = ground;
    const byBarriers = byBoard.get(board) ?? new WeakMap<Barriers, WeakMap<Obstacles, BySide>>();
    byBoard.set(board, byBarriers);
    const byObstacles = byBarriers.get(barriers) ?? new WeakMap<Obstacles, BySide>();
    byBarriers.set(barriers, byObstacles);
    const bySide: BySide = byObstacles.get(obstacles) ?? new Map();
    byObstacles.set(obstacles, bySide);
    const sight = sightNow(ground);
    const dark = layout.keys.filter((key) => {
      const hex = ground.shades[key] && board[key]?.hex;
      return hex && sightAt(ground, hex) === DARK;
    });
    const view = `${side} ${sight} ${dark.join(" ")}`;
    const known = bySide.get(view);
    if (known) return known;
    const barred = layout.keys.filter((key) => obstacles[key] || isBarred(ground, side, key));
    let change = `${sight} ${barred.join(" ")} / ${dark.join(" ")}`;
    for (const key of layout.keys) {
      if (board[key] !== start[key]) change += ` ${key}:${board[key]?.terrain}`;
    }
    const sights = layout.keys.map((key) => (dark.includes(key) ? DARK : sight));
    const costs = (unit: string) => costsOf(rules, layout, board, barred, unit);
    const ways = byChange.get(change) ?? {
      hit: remember((unit) => wayOf(layout, costs(unit), profile(unit), sights)),
      walk: remember((unit) => wayOf(layout, costs(unit), { ...profile(unit), ...THERE }, sights)),
    };
    byChange.set(change, ways);
    bySide.set(view, ways);
    return ways;
  }
}

function remember<T>(make: (key: string) => T): (key: string) => T {
  const known = new Map<string, T>();
  return (key) => {
    let value = known.get(key);
    if (value === undefined) {
      value = make(key);
      known.set(key, value);
    }
    return value;
  };
}

function layoutOf(board: Board): Layout {
  const fields = Object.values(board);
  const keys = fields.map(({ hex }) => hexKey(hex));
  const numbers = new Map(keys.map((key, index) => [key, index]));
  const away = new Uint8Array(fields.length ** 2);
  fields.forEach(({ hex }, row) => {
    fields.forEach((other, column) => {
      away[row * fields.length + column] = distance(hex, other.hex);
    });
  });
  return {
    keys,
    heights: fields.map(({ height }) => height),
    next: fields.map(({ hex }) => neighbours(hex).flatMap((other) => numbers.get(hexKey(other)) ?? [])),
    away,
  };
}

function profileOf(rules: Rules, unit: string): Profile {
  const {
    armour,
    speed,
    attack,
    range,
    charge,
    drains = 0,
    fervour,
    preys = 0,
    health: full,
    abilities = [],
  } = unitDef(rules, unit);
  const normal = {
    attack,
    armour,
    speed,
    range,
    thrown: false,
    nearest: 1,
    charge,
    drains,
    fervour,
    preys,
    full,
  };
  for (const ability of abilities) {
    if (ability.use === "blast" && ability.attack > attack) {
      const { attack: harder, range: far, radius } = ability;
      return { ...normal, attack: harder, range: far, thrown: true, nearest: radius + 1 };
    }
  }
  return normal;
}

/** To enter each hex, 0 = impossible. */
function costsOf(
  rules: Rules,
  { keys }: Layout,
  board: Board,
  barred: readonly HexKey[],
  unit: string,
): number[] {
  const terrain = remember((id: string) => moveCostOf(rules, unit, id) ?? 0);
  return keys.map((key) => (barred.includes(key) ? 0 : terrain(board[key]?.terrain ?? "")));
}

function wayOf(layout: Layout, costs: readonly number[], profile: Profile, sights: readonly number[]): Way {
  const size = costs.length;
  const tables: Int16Array[] = [];
  return (from, target) => {
    let table = tables[target];
    if (!table) {
      table = walkBack(layout, costs, profile, target, sights);
      tables[target] = table;
    }
    const cost = table[from] ?? UNKNOWN;
    return cost === UNKNOWN ? NO_WAY + (layout.away[target * size + from] ?? 0) : cost;
  };
}

/** From all hexes where the unit can hit the target, backwards over the whole board. */
function walkBack(
  { heights, next, away }: Layout,
  costs: readonly number[],
  { range, thrown, nearest }: Profile,
  target: number,
  /** How far one sees from each hex. */
  sights: readonly number[],
): Int16Array {
  const size = costs.length;
  const best = new Int16Array(size).fill(UNKNOWN);
  const open: number[] = [];
  for (let hex = 0; hex < size; hex++) {
    const far = away[target * size + hex] ?? 0;
    const most = thrown ? range : rangeFrom(range, heights[hex] ?? 0, heights[target] ?? 0);
    if (far < nearest || far > most || far > (sights[hex] ?? 0) || !costs[hex]) continue;
    best[hex] = 0;
    open.push(hex);
  }
  // Not in the order of cost, so a hex can come up more than once. On a small board that is faster than sorting
  for (let at = 0; at < open.length; at++) {
    const to = open[at] ?? 0;
    const height = heights[to] ?? 0;
    const rest = (best[to] ?? 0) + (costs[to] ?? 0);
    for (const hex of next[to] ?? []) {
      if (!costs[hex]) continue;
      const climb = height - (heights[hex] ?? 0);
      if (Math.abs(climb) >= CLIFF) continue;
      const total = rest + Math.max(0, climb) * CLIMB;
      if (total >= (best[hex] ?? 0)) continue;
      best[hex] = total;
      open.push(hex);
    }
  }
  return best;
}

/** The board stays the same object until its terrain changes: what was worked out for one command serves the next. */
const known = new WeakMap<Rules, WeakMap<Board, Distances>>();

export function distancesOf(rules: Rules, board: Board): Distances {
  const boards = known.get(rules) ?? new WeakMap<Board, Distances>();
  known.set(rules, boards);
  const distances = boards.get(board) ?? createDistances(rules, board);
  boards.set(board, distances);
  return distances;
}
