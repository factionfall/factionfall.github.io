// Geysers: a ring of stones around the hole, and an arrow for where they throw somebody. Whether one boils is up to the story: its colours,
// and what rises from it (`grounds` of its effects).
import { type InstancedMesh, Vector3 } from "three";
import { DIRECTIONS } from "../core/hex.ts";
import type { FieldMap } from "../core/map.ts";
import type { Flows } from "./currents.ts";
import type { Look } from "./ground.ts";
import { along, type Block, meshOf } from "./rails.ts";
import { spaceAt } from "./space.ts";

/** Stones in the ring, and how far they are from the middle. */
const [STONES, WIDE] = [9, 0.82];

export function geysersOf(fields: FieldMap, look: Look, geysers: Flows): InstancedMesh | null {
  const blocks: Block[] = [];
  for (const { hex, height, terrain } of fields.values()) {
    const to = geysers.get(terrain);
    if (to === undefined) continue;
    const { fill = "#8a8478", other = fill } = look.terrain[terrain] ?? {};
    const middle = spaceAt(hex, height);
    const step = DIRECTIONS[to] ?? { q: 1, r: 0 };
    const put = along(blocks, middle, spaceAt({ q: hex.q + step.q, r: hex.r + step.r }, height));
    // Open towards the side to which it throws
    for (let stone = 1; stone < STONES; stone++) {
      const angle = (stone * 2 * Math.PI) / STONES;
      const high = 0.16 + ((stone * 5) % 3) * 0.05;
      const size = new Vector3(0.34, high, 0.34);
      put(WIDE * Math.cos(angle), WIDE * Math.sin(angle), high / 2, size, stone % 2 ? other : fill);
    }
  }
  return meshOf(blocks);
}
