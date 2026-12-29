// Painted like a figure of tin: what sticks out is lighter, what lies deep is darker, and so is what is close to the ground.
// Computed once, into the colours of the corners, so it costs nothing while a battle is running.

/** Bent less than this is a round shape and not an edge. */
const ROUND = 0.22;
const LIGHT = { by: 1.1, most: 0.45 };
const DARK = { by: 1.5, most: 0.5 };
/** Units of the kit: up to here it gets darker, by so much at the ground. */
const LOW = { below: 0.9, by: 0.28 };
/** Corners closer than this are one. */
const GRID = 400;
/** More cells than any figure is wide. */
const WIDE = 65536;
/** Brighter than white is what shines by itself. */
const SHINES = 1;

export type Painted = Readonly<Record<"places" | "normals" | "corners", readonly number[]>> & {
  readonly colours: number[];
};

export function brush({ places, normals, colours, corners }: Painted): void {
  const count = places.length / 3;
  const at = (list: ArrayLike<number>, index: number) => list[index] ?? 0;
  // Where two sides meet, the kit has one corner for each: together they know how the edge runs
  const known = new Map<number, number>();
  const spots = new Uint32Array(count);
  const ways = new Float32Array(count * 3);
  const cell = (index: number) => Math.round(at(places, index) * GRID) + WIDE / 2;
  for (let corner = 0; corner < count; corner++) {
    const key = (cell(corner * 3) * WIDE + cell(corner * 3 + 1)) * WIDE + cell(corner * 3 + 2);
    const spot = known.get(key) ?? corner;
    known.set(key, spot);
    spots[corner] = spot;
    for (let axis = 0; axis < 3; axis++)
      ways[spot * 3 + axis] = at(ways, spot * 3 + axis) + at(normals, corner * 3 + axis);
  }
  const sums = new Float32Array(count);
  const seen = new Uint16Array(count);
  const look = (from: number, to: number) => {
    const spot = at(spots, from);
    let [far, long, along] = [0, 0, 0];
    for (let axis = 0; axis < 3; axis++) {
      const step = at(places, to * 3 + axis) - at(places, from * 3 + axis);
      const way = at(ways, spot * 3 + axis);
      far += step * step;
      long += way * way;
      along += step * way;
    }
    if (far === 0 || long === 0) return;
    sums[spot] = at(sums, spot) + along / Math.sqrt(far * long);
    seen[spot] = at(seen, spot) + 1;
  };
  for (let first = 0; first < corners.length; first += 3) {
    const [a, b, c] = [at(corners, first), at(corners, first + 1), at(corners, first + 2)];
    look(a, b);
    look(a, c);
    look(b, a);
    look(b, c);
    look(c, a);
    look(c, b);
  }
  for (let corner = 0; corner < count; corner++) {
    const [r, g, b] = [corner * 3, corner * 3 + 1, corner * 3 + 2];
    if (Math.max(at(colours, r), at(colours, g), at(colours, b)) > SHINES) continue;
    const spot = at(spots, corner);
    const deep = at(sums, spot) / Math.max(1, at(seen, spot));
    const edge = Math.min(LIGHT.most, Math.max(0, -deep - ROUND) * LIGHT.by);
    const hollow = Math.min(DARK.most, Math.max(0, deep) * DARK.by);
    const low = LOW.by * Math.max(0, 1 - Math.max(0, at(places, g)) / LOW.below);
    const by = (1 + edge - hollow) * (1 - low);
    for (const index of [r, g, b]) colours[index] = Math.min(SHINES, at(colours, index) * by);
  }
}
