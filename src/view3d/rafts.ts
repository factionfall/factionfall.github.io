// Rafts: logs side by side on the water, tied together, and arrows for where they drift to. Each hex is a piece of its own, because it moves.
import { Group, Vector3 } from "three";
import { DIRECTIONS, type Hex, type HexKey, hexKey } from "../core/hex.ts";
import type { FieldMap } from "../core/map.ts";
import type { TerrainDef } from "../story/types.ts";
import type { Frame } from "../view/frame.ts";
import { eased } from "../view/spots.ts";
import { arrowsOf } from "./currents.ts";
import type { Look } from "./ground.ts";
import { along, type Block, meshOf } from "./rails.ts";
import { spaceAt } from "./space.ts";

/** By id of the terrain: where it drifts to, and what is below it. */
export type Rafts = ReadonlyMap<string, NonNullable<TerrainDef["floats"]>>;

const ROPE = "#e0c890";
/** Across the way: so many logs, over the whole width of a hex. */
const [LOGS, WIDE] = [5, 1.98];

export function raftsOf(fields: FieldMap, look: Look, rafts: Rafts): Group | null {
  const all = new Group();
  for (const field of fields.values()) {
    const { hex, height, terrain } = field;
    const floats = rafts.get(terrain);
    if (!floats) continue;
    const { fill = "#8a6238", other = fill } = look.terrain[terrain] ?? {};
    const blocks: Block[] = [];
    const middle = spaceAt(hex, height);
    const step = DIRECTIONS[floats.to] ?? { q: 1, r: 0 };
    const end = spaceAt({ q: hex.q + step.q, r: hex.r + step.r }, height);
    const long = middle.distanceTo(end);
    const put = along(blocks, middle, end);
    const each = WIDE / LOGS;
    for (let log = 0; log < LOGS; log++) {
      // Their ends do not lie in one line
      const askew = ((log * 2) % 3) * 0.05 - 0.05;
      const size = new Vector3(long * 0.98, 0.24, each * 0.9);
      put(askew, (log - (LOGS - 1) / 2) * each, -0.12, size, log % 2 ? other : fill);
    }
    for (const at of [-0.36, 0.36]) put(at * long, 0, 0, new Vector3(0.09, 0.05, WIDE), ROPE);
    const piece = new Group();
    piece.name = hexKey(hex);
    const way = new Map([[terrain, floats.to]]);
    for (const one of [meshOf(blocks), arrowsOf(new Map([[hexKey(hex), field]]), look, way)])
      if (one) piece.add(one);
    all.add(piece);
  }
  return all.children.length > 0 ? all : null;
}

/** While rafts are on their way: how far whatever is drawn on a hex is from there. */
export function shiftsOf(frame: Frame | null, heightOf: (hex: Hex) => number): ReadonlyMap<HexKey, Vector3> {
  if (!frame?.afloat) return new Map();
  const { moves, landed } = frame.afloat;
  const part = eased(frame.time) - (landed ? 1 : 0);
  return new Map(
    moves.map(({ from, to }) => {
      const way = spaceAt(to, heightOf(to)).sub(spaceAt(from, heightOf(from)));
      return [hexKey(landed ? to : from), way.multiplyScalar(part)];
    }),
  );
}
