// Beams of light from lamps, by mirrors to wherever they end: a bright line, and a glow around it.
import { AdditiveBlending, BoxGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Vector3 } from "three";
import type { Ray } from "../core/battle/light.ts";
import type { Hex } from "../core/hex.ts";
import { along, type Block } from "./rails.ts";
import { spaceAt } from "./space.ts";

/** Over the ground: where lamps and mirrors have their middle, and most figures their chest. */
const HIGH = 1.05;
const LIGHT = "#ffe9a0";
/** Width, and how much of what is behind is lost. */
const LAYERS = [
  [0.07, 0.95],
  [0.24, 0.28],
] as const;

/** One for each layer. Empty: it is dark. */
export function beamsOf(rays: readonly Ray[], heightOf: (hex: Hex) => number): InstancedMesh[] {
  return LAYERS.flatMap(([wide, opacity]) => {
    const blocks: Block[] = [];
    for (const { from, way } of rays) {
      // In one plane, over lower ground as well
      const height = heightOf(from);
      let start = spaceAt(from, height);
      for (const hex of way) {
        const end = spaceAt(hex, height);
        const long = start.distanceTo(end);
        along(blocks, start, end)(long / 2, 0, HIGH, new Vector3(long, wide, wide), LIGHT);
        start = end;
      }
    }
    if (blocks.length === 0) return [];
    const material = new MeshBasicMaterial({
      ...{ color: LIGHT, transparent: true, opacity, depthWrite: false },
      ...{ blending: AdditiveBlending, toneMapped: false, fog: false },
    });
    const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, blocks.length);
    blocks.forEach(({ at }, index) => {
      mesh.setMatrixAt(index, new Matrix4().copy(at));
    });
    mesh.frustumCulled = false;
    return [mesh];
  });
}
