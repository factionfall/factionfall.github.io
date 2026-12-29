// Rails on the ground, from hex to hex: they show which way a cart will take.
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { DIRECTIONS, type Hex, hexKey } from "../core/hex.ts";
import type { FieldMap } from "../core/map.ts";
import { linear, rgbOf } from "./paint.ts";
import { spaceAt } from "./space.ts";

const UP = new Vector3(0, 1, 0);
/** From the middle of the way to each rail. */
const GAUGE = 0.3;
const [IRON, WOOD] = ["#b9bec6", "#6b4a30"] as const;

/** The places in DIRECTIONS in which the rails go on. */
export function railsFrom(fields: FieldMap, rails: ReadonlySet<string>, { q, r }: Hex): number[] {
  return DIRECTIONS.flatMap((step, index) => {
    const next = fields.get(hexKey({ q: q + step.q, r: r + step.r }));
    return next && rails.has(next.terrain) ? [index] : [];
  });
}

/** How far something that looks to the right is turned around so that it looks from one hex to the other. */
export function turnTowards(from: Vector3, to: Vector3): number {
  return Math.atan2(from.z - to.z, to.x - from.x);
}

export function railsOf(fields: FieldMap, rails: ReadonlySet<string>): InstancedMesh | null {
  const pieces: { readonly at: Matrix4; readonly colour: string }[] = [];
  for (const { hex, height, terrain } of fields.values()) {
    if (!rails.has(terrain)) continue;
    const middle = spaceAt(hex, height);
    // Half of the way to each neighbour: the other half is theirs. One that is alone looks like a piece of a line
    const ways = railsFrom(fields, rails, hex);
    for (const index of ways.length > 0 ? ways : [0, 3]) {
      const step = DIRECTIONS[index] ?? { q: 1, r: 0 };
      const end = spaceAt({ q: hex.q + step.q, r: hex.r + step.r }, height);
      const turn = new Quaternion().setFromAxisAngle(UP, turnTowards(middle, end));
      const long = middle.distanceTo(end) / 2;
      const put = (ahead: number, aside: number, up: number, size: Vector3, colour: string) => {
        const at = new Vector3(ahead, up, aside).applyQuaternion(turn).add(middle);
        pieces.push({ at: new Matrix4().compose(at, turn, size), colour });
      };
      for (const side of [-GAUGE, GAUGE]) put(long / 2, side, 0.09, new Vector3(long, 0.07, 0.07), IRON);
      for (const ahead of [0.2, 0.6]) put(long * ahead, 0, 0.03, new Vector3(0.14, 0.06, 0.92), WOOD);
    }
  }
  if (pieces.length === 0) return null;
  const mesh = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    new MeshStandardMaterial({ roughness: 0.7 }),
    pieces.length,
  );
  pieces.forEach(({ at, colour }, index) => {
    const [r, g, b] = rgbOf(colour as `#${string}`);
    mesh.setMatrixAt(index, at);
    mesh.setColorAt(index, new Color(linear(r), linear(g), linear(b)));
  });
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
