// Boards that are drawn anew for each battle (GAME_DESIGN §6). Everything comes in pairs, one turned half way around the
// middle: each side sees the same board from its own edge, or on a `loose` one the same things as far away, so chance favours nobody.
import type {
  BoardDef,
  BoardFeatureDef,
  MistDef,
  ReservesDef,
  RhythmDef,
  StrikesDef,
  WindDef,
} from "../../story/types.ts";
import {
  DIRECTIONS,
  distance,
  fromOffset,
  type Hex,
  type HexKey,
  hexFrom,
  hexKey,
  neighbours,
  toOffset,
} from "../hex.ts";
import type { Field, FieldMap } from "../map.ts";
import { createRng, type Rng, seedRng } from "../rng.ts";
import { isAfloat, type Rules, terrainDef } from "../rules.ts";
import { ZONE } from "../world/deploy.ts";
import { plantedFor, tasked } from "./boardTask.ts";
import type { Side, Strikes, Task } from "./state.ts";
import { drawStrikes } from "./strikes.ts";

/** So many places are tried for each pair before the board goes without it. */
const TRIES = 60;

export type DrawnBoard = {
  readonly board: FieldMap;
  readonly obstacles: Readonly<Record<HexKey, string>>;
  readonly strikes?: Strikes;
  readonly rhythm?: RhythmDef;
  readonly wind?: WindDef;
  readonly mist?: MistDef;
  readonly reserves?: ReservesDef;
  readonly captains?: { readonly shield: number };
  readonly goal?: { readonly hexes: readonly HexKey[]; readonly needed: number };
  readonly task?: Task;
  /** Comes with one of the armies, under the id `GUEST`. */
  readonly guest?: { readonly side: Side; readonly unit: string };
};
/** What was put on the ground, by hex. Empty: nothing may be put there. */
type Features = ReadonlyMap<HexKey, Put>;
type Put = { readonly terrain?: string; readonly height?: 1; readonly obstacle?: string };

/** Where a hex lies for whoever looks from the other edge. Exact only with an even number of rows. */
export function turned({ columns, rows }: BoardDef, hex: Hex): Hex {
  const { column, row } = toOffset(hex);
  return fromOffset(columns - 1 - column, rows - 1 - row);
}

/** The same board for the same seed. Both edges stay free, and there are always two ways from one to the other. */
export function drawBoard(rules: Rules, def: BoardDef, seed: number): DrawnBoard {
  const rng = createRng(seedRng(seed, "board"));
  const planted = plantedFor(def, (hex) => turned(def, hex));
  // The other side has nothing there, but nothing else either
  let features: Features = new Map([
    ...planted.map(({ hex }) => [hexKey(turned(def, hex)), {}] as const),
    ...planted.map(({ hex, obstacle }) => [hexKey(hex), { obstacle }] as const),
  ]);
  // What has a fixed shape comes first: a law or a plan may bring it to a place that is full of other things
  const isFixed = ({ stamp }: BoardFeatureDef) => stamp !== undefined;
  const inOrder = [...def.features.filter(isFixed), ...def.features.filter((one) => !isFixed(one))];
  for (const feature of inOrder) {
    for (let pairs = between(rng, feature.count); pairs > 0; pairs--) {
      features = withPair(rules, def, features, feature, rng);
    }
  }
  const board = new Map<HexKey, Field>();
  const obstacles: Record<HexKey, string> = {};
  for (const hex of hexesOf(def)) {
    const key = hexKey(hex);
    const feature = features.get(key);
    board.set(key, { hex, terrain: feature?.terrain ?? def.ground, height: feature?.height ?? 0 });
    if (feature?.obstacle) obstacles[key] = feature.obstacle;
  }
  return {
    ...{ board, obstacles },
    ...(def.strikes && { strikes: strikesOn(def, def.strikes, features, seed) }),
    ...(def.captains && { captains: def.captains }),
    ...(def.rhythm && { rhythm: def.rhythm }),
    ...(def.wind && { wind: windOn(def.wind, seed) }),
    ...(def.mist && { mist: def.mist }),
    ...(def.reserves && { reserves: def.reserves }),
    ...(def.task && tasked(def, def.task, (hex) => turned(def, hex))),
    ...(def.circle && { goal: { hexes: circleOf(def).map(hexKey), needed: def.circle.points } }),
  };
}

/** Only where nothing was put: a stone shall not take away what a place is about. Its own numbers, so that the board stays the same. */
function strikesOn(def: BoardDef, strikes: StrikesDef, features: Features, seed: number): Strikes {
  const hexes = new Map(hexesOf(def).map((hex) => [hexKey(hex), hex]));
  const hexOf = (key: HexKey) => hexes.get(key) ?? hexFrom(key);
  const isFree = (key: HexKey) => !features.has(key);
  // Stones fall in pairs that are turned exactly, also on a loose board
  const free = new Set(
    [...hexes.keys()].filter((key) => isFree(key) && isFree(hexKey(turned(def, hexOf(key))))),
  );
  return drawStrikes(
    strikes,
    free,
    (key) => hexKey(turned(def, hexOf(key))),
    (key) => neighbours(hexOf(key)).map(hexKey),
    createRng(seedRng(seed, "strikes")),
  );
}

/** Begins with any of its ways: otherwise the same side would always have it at their back first. */
function windOn(wind: WindDef, seed: number): WindDef {
  const first = createRng(seedRng(seed, "wind")).int(wind.blows.length);
  return { ...wind, blows: [...wind.blows.slice(first), ...wind.blows.slice(0, first)] };
}

/** The two hexes in the middle and all around them, or the three places instead. The same from both edges. */
export function circleOf(def: BoardDef): Hex[] {
  const row = def.rows / 2 - 1;
  // Every second row is shifted by half a hex: so the two are always neighbours
  const one = fromOffset(Math.floor((def.columns - (row % 2)) / 2), row);
  const middles = [one, turned(def, one)];
  if (def.circle?.apart) {
    const above = fromOffset(Math.floor((def.columns - 1) / 2), 1);
    const ends = [above, turned(def, above)];
    // In the middle only what touches both, otherwise the three would grow together
    return hexesOf(def).filter(
      (hex) =>
        middles.every((middle) => distance(hex, middle) <= 1) || ends.some((end) => distance(hex, end) <= 1),
    );
  }
  return hexesOf(def).filter((hex) => middles.some((middle) => distance(hex, middle) <= 1));
}

const between = (rng: Rng, [least, most]: readonly [number, number]) => least + rng.int(most - least + 1);

const hexesOf = ({ columns, rows }: BoardDef): Hex[] =>
  Array.from({ length: columns * rows }, (_, index) =>
    fromOffset(index % columns, Math.floor(index / columns)),
  );

function withPair(
  rules: Rules,
  def: BoardDef,
  before: Features,
  feature: BoardFeatureDef,
  rng: Rng,
): Features {
  if (feature.stamp) return withStamp(rules, def, before, feature, rng);
  const size = between(rng, feature.size ?? [1, 1]);
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const hexes = grown(def, before, feature, size, rng);
    const others = hexes && counterpart(def, before, feature, hexes, rng);
    if (!others || (feature.apart && touchesItself(before, feature, hexes, others))) continue;
    const after = new Map(before);
    const { terrain, height, obstacle, carries, turned: mirrored = terrain } = feature;
    hexes.forEach((hex, index) => {
      const other = others[index] ?? turned(def, hex);
      const on = index === 0 ? (carries ?? obstacle) : obstacle;
      const more = { ...(height && { height }), ...(on !== undefined && { obstacle: on }) };
      after.set(hexKey(hex), { ...more, ...(terrain !== undefined && { terrain }) });
      after.set(hexKey(other), { ...more, ...(mirrored !== undefined && { terrain: mirrored }) });
    });
    if (!blocks(rules, { ...feature, obstacle: carries ?? obstacle }) || isOpen(rules, def, after))
      return after;
  }
  return before;
}

/** `columns` says where it begins: from there it may reach to both sides, up to where the armies stand, and over the middle as well. */
function withStamp(
  rules: Rules,
  def: BoardDef,
  before: Features,
  { stamp = [], columns }: BoardFeatureDef,
  rng: Rng,
): Features {
  const circle = new Set(def.circle ? circleOf(def).map(hexKey) : []);
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const start = fromOffset(between(rng, columns), rng.int(def.rows));
    const after = new Map(before);
    const fits = stamp.every(({ at: [q, r], terrain, height, turned: other, ...own }) => {
      const hex = { q: start.q + q, r: start.r + r };
      const { column, row } = toOffset(hex);
      const inside = column >= ZONE && column < def.columns - ZONE && row >= 0 && row < def.rows;
      const across = turned(def, hex);
      if (!inside || circle.has(hexKey(hex)) || after.has(hexKey(hex)) || after.has(hexKey(across)))
        return false;
      const put = { ...own, ...(terrain && { terrain }), ...(height && { height }) };
      after.set(hexKey(hex), put);
      after.set(hexKey(across), { ...put, ...other });
      return true;
    });
    if (fits && isOpen(rules, def, after)) return after;
  }
  return before;
}

/**
 * The same for the other side: turned half around, and on a `loose` board moved along the edge as well. Never nearer to an army or
 * farther away, and as often up as down: so chance still favours nobody. Null if there is no room.
 */
function counterpart(
  def: BoardDef,
  before: Features,
  feature: BoardFeatureDef,
  own: readonly Hex[],
  rng: Rng,
): readonly Hex[] | null {
  const taken = new Set([...own, ...(def.circle ? circleOf(def) : [])].map(hexKey));
  const exact = own.map((hex) => turned(def, hex));
  const fits = (hexes: readonly Hex[]) =>
    hexes.every((hex) => {
      const { row } = toOffset(hex);
      return row >= 0 && row < def.rows && !before.has(hexKey(hex)) && !taken.has(hexKey(hex));
    });
  // What has a direction, or ends that belong together, has to lie as it was meant
  const { loose = 0 } = feature.turned || feature.apart || feature.spaced ? {} : def;
  // Every second row is shifted by half a hex: only by an even number of rows a shape stays the shape it is
  const step = own.length > 1 ? 2 : 1;
  const ways = Array.from({ length: Math.floor(loose / step) }, (_, index) => (index + 1) * step);
  const moved = (loose > 0 ? rng.shuffled(ways.flatMap((by) => [by, -by])) : []).map((by) =>
    exact.map((hex) => {
      const { column, row } = toOffset(hex);
      return fromOffset(column, row + by);
    }),
  );
  return [...moved, exact].find(fits) ?? null;
}

/** Whether there is the same ground beside it, also the half of the other side. */
function touchesItself(
  before: Features,
  { terrain }: BoardFeatureDef,
  own: readonly Hex[],
  others: readonly Hex[],
) {
  const across = new Set(others.map(hexKey));
  const isSame = (hex: Hex) => before.get(hexKey(hex))?.terrain === terrain;
  return (
    own.flatMap(neighbours).some((hex) => across.has(hexKey(hex)) || isSame(hex)) ||
    others.flatMap(neighbours).some(isSame)
  );
}

/** Hexes that hang together, null if there is no room. */
function grown(
  def: BoardDef,
  taken: Features,
  { columns, upright, spaced }: BoardFeatureDef,
  size: number,
  rng: Rng,
): Hex[] | null {
  const own = new Set<HexKey>();
  const circle = new Set(def.circle ? circleOf(def).map(hexKey) : []);
  const isFree = (hex: Hex) => {
    const { column, row } = toOffset(hex);
    if (circle.has(hexKey(hex))) return false;
    const inside = column >= columns[0] && column < def.columns - columns[0] && row >= 0 && row < def.rows;
    return inside && !taken.has(hexKey(hex)) && !own.has(hexKey(hex)) && !own.has(hexKey(turned(def, hex)));
  };
  const hexes: Hex[] = [];
  let options = [fromOffset(between(rng, columns), rng.int(def.rows))].filter(isFree);
  if (spaced) {
    const [start] = options;
    const { q, r } = rng.pick(DIRECTIONS);
    const line = Array.from({ length: size }, (_, index) => ({
      q: (start?.q ?? 0) + 2 * index * q,
      r: (start?.r ?? 0) + 2 * index * r,
    }));
    const fits = line.every((hex) => {
      const free = isFree(hex);
      own.add(hexKey(hex));
      return free;
    });
    return start && fits ? line : null;
  }
  while (options.length > 0) {
    const hex = rng.pick(options);
    own.add(hexKey(hex));
    hexes.push(hex);
    if (hexes.length === size) return hexes;
    options = (
      upright ? neighbours(hex).filter(({ r }) => r === hex.r + 1) : hexes.flatMap(neighbours)
    ).filter(isFree);
  }
  return null;
}

/** A bridge may be gone, and a raft elsewhere, when somebody needs it, so there have to be ways without it. */
function blocks(
  rules: Rules,
  { terrain, obstacle }: { terrain?: string | undefined; obstacle?: string | undefined },
): boolean {
  const def = terrain === undefined ? undefined : terrainDef(rules, terrain);
  return obstacle !== undefined || (def !== undefined && (def.moveCost === null || isAfloat(def)));
}

/** Nobody is walled in, and no single squad can hold the only way across. */
function isOpen(rules: Rules, def: BoardDef, features: Features): boolean {
  const { next, inside } = gridOf(def);
  const free = next.map((_, index) => {
    const feature = features.get(keyAt(def, index));
    return !feature || !blocks(rules, feature);
  });
  const all = free.filter(Boolean).length;
  // The edges are always free
  const goal = next.length - 1;
  if (walk(next, free, goal, -1).count < all) return false;
  return inside.every((held) => !free[held] || walk(next, free, goal, held).arrived);
}

/** From the first hex to all that can be reached, or only until `goal` if somebody holds one of them. */
function walk(
  next: Grid["next"],
  free: readonly boolean[],
  goal: number,
  held: number,
): { readonly count: number; readonly arrived: boolean } {
  const seen = new Uint8Array(next.length);
  if (held >= 0) seen[held] = 1;
  seen[0] = 1;
  const open = [0];
  for (let at = 0; at < open.length; at++) {
    for (const to of next[open[at] ?? 0] ?? []) {
      if (seen[to] || !free[to]) continue;
      if (to === goal && held >= 0) return { count: open.length, arrived: true };
      seen[to] = 1;
      open.push(to);
    }
  }
  return { count: open.length, arrived: seen[goal] === 1 };
}

/** Hexes as numbers, row by row: each drawing asks many times. `inside`: those where no army stands. */
type Grid = { readonly next: readonly (readonly number[])[]; readonly inside: readonly number[] };
const grids = new Map<string, Grid>();
const keyAt = ({ columns }: BoardDef, index: number) =>
  hexKey(fromOffset(index % columns, Math.floor(index / columns)));

function gridOf(def: BoardDef): Grid {
  const size = `${def.columns} ${def.rows}`;
  const known = grids.get(size);
  if (known) return known;
  const numbers = new Map(hexesOf(def).map((hex, index) => [hexKey(hex), index]));
  const next = hexesOf(def).map((hex) => neighbours(hex).flatMap((to) => numbers.get(hexKey(to)) ?? []));
  const columnOf = (index: number) => index % def.columns;
  const inside = [...numbers.values()].filter(
    (index) => columnOf(index) >= ZONE && columnOf(index) < def.columns - ZONE,
  );
  const grid = { next, inside };
  grids.set(size, grid);
  return grid;
}
