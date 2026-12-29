// Rope bridges: planks with gaps between them, and a rope on either side. There is nothing below, and that has to be seen.
import { type InstancedMesh, Vector3 } from "three";
import { DIRECTIONS, hexKey } from "../core/hex.ts";
import type { FieldMap } from "../core/map.ts";
import type { Look } from "./ground.ts";
import { along, type Block, meshOf } from "./rails.ts";
import { spaceAt } from "./space.ts";

const ROPE = "#d9bd84";
/** Planks for each half of a hex, and how much of the way they leave open. */
const [PLANKS, GAP] = [3, 0.24];
/** Half of its width. */
const SIDE = 0.62;
/** How high the ropes are over the planks. */
const HAND = 0.52;

/** Where it goes on: to its other hexes, and at its ends straight on to firm ground. */
export function waysOf(fields: FieldMap, bridges: ReadonlySet<string>, { q, r }: { q: number; r: number }) {
  const next = DIRECTIONS.flatMap((step, index) => {
    const terrain = fields.get(hexKey({ q: q + step.q, r: r + step.r }))?.terrain;
    return terrain !== undefined && bridges.has(terrain) ? [index] : [];
  });
  const [only] = next;
  return only === undefined ? [0, 3] : next.length === 1 ? [only, (only + 3) % 6] : next;
}

export function bridgesOf(fields: FieldMap, look: Look, bridges: ReadonlySet<string>): InstancedMesh | null {
  const blocks: Block[] = [];
  for (const { hex, height, terrain } of fields.values()) {
    if (!bridges.has(terrain)) continue;
    const { fill = "#8a6238", other = fill } = look.terrain[terrain] ?? {};
    const middle = spaceAt(hex, height);
    for (const index of waysOf(fields, bridges, hex)) {
      const step = DIRECTIONS[index] ?? { q: 1, r: 0 };
      const end = spaceAt({ q: hex.q + step.q, r: hex.r + step.r }, height);
      const long = middle.distanceTo(end) / 2;
      const put = along(blocks, middle, end);
      const each = long / PLANKS;
      for (let plank = 0; plank < PLANKS; plank++) {
        // Not one like the other: somebody has nailed them together in a hurry
        const askew = ((hex.q * 3 + hex.r * 5 + plank + index) % 3) * 0.05;
        const size = new Vector3(each * (1 - GAP), 0.07, 2 * SIDE + askew);
        put(each * (plank + 0.5), askew - 0.05, -0.015, size, plank % 2 ? other : fill);
      }
      for (const side of [-SIDE, SIDE]) {
        put(long / 2, side, -0.03, new Vector3(long, 0.07, 0.07), ROPE);
        put(long / 2, side, HAND, new Vector3(long, 0.055, 0.055), ROPE);
        put(long * 0.5, side, HAND / 2, new Vector3(0.045, HAND, 0.045), ROPE);
      }
    }
  }
  return meshOf(blocks);
}
