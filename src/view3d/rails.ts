// What lies on the ground from hex to hex: rails, which show the way that a cart will take, and seesaws with their two ends.
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { DIRECTIONS, type Hex, hexKey } from "../core/hex.ts";
import type { FieldMap } from "../core/map.ts";
import type { Colour } from "../story/types.ts";
import type { Look } from "./ground.ts";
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

export type Block = { readonly at: Matrix4; readonly colour: Colour };

/** Puts blocks beside a line that begins at `start`: so far ahead, to the side and up. */
export function along(blocks: Block[], start: Vector3, end: Vector3) {
  const turn = new Quaternion().setFromAxisAngle(UP, turnTowards(start, end));
  return (ahead: number, aside: number, up: number, size: Vector3, colour: Colour) => {
    const at = new Vector3(ahead, up, aside).applyQuaternion(turn).add(start);
    blocks.push({ at: new Matrix4().compose(at, turn, size), colour });
  };
}

export function railsOf(fields: FieldMap, rails: ReadonlySet<string>): InstancedMesh | null {
  const blocks: Block[] = [];
  for (const { hex, height, terrain } of fields.values()) {
    if (!rails.has(terrain)) continue;
    const middle = spaceAt(hex, height);
    // Half of the way to each neighbour: the other half is theirs. One that is alone looks like a piece of a line
    const ways = railsFrom(fields, rails, hex);
    for (const index of ways.length > 0 ? ways : [0, 3]) {
      const step = DIRECTIONS[index] ?? { q: 1, r: 0 };
      const end = spaceAt({ q: hex.q + step.q, r: hex.r + step.r }, height);
      const long = middle.distanceTo(end) / 2;
      const put = along(blocks, middle, end);
      for (const side of [-GAUGE, GAUGE]) put(long / 2, side, 0.09, new Vector3(long, 0.07, 0.07), IRON);
      for (const ahead of [0.2, 0.6]) put(long * ahead, 0, 0.03, new Vector3(0.14, 0.06, 0.92), WOOD);
    }
  }
  return meshOf(blocks);
}

/** A plank with a seat at either end, over a round piece of wood in the middle. Striped, so that everybody sees both ends at once. */
export function seesawsOf(fields: FieldMap, look: Look, seesaws: ReadonlySet<string>): InstancedMesh | null {
  const blocks: Block[] = [];
  for (const { hex, height, terrain } of fields.values()) {
    if (!seesaws.has(terrain)) continue;
    const colour = look.terrain[terrain]?.line ?? "#ffffff";
    const middle = spaceAt(hex, height);
    for (const { q, r } of DIRECTIONS) {
      const other = { q: hex.q + q, r: hex.r + r };
      if (fields.get(hexKey(other))?.terrain !== terrain) continue;
      const end = spaceAt(other, height);
      const long = middle.distanceTo(end) / 2;
      const put = along(blocks, middle, end);
      // From behind the feet of whoever stands here to the middle, where the other half begins
      const [from, stripes] = [-0.62, 5];
      const wide = (long - from) / stripes;
      for (let stripe = 0; stripe < stripes; stripe++)
        put(
          from + wide * (stripe + 0.5),
          0,
          0.1,
          new Vector3(wide, 0.08, 0.62),
          stripe % 2 ? "#f6efe0" : colour,
        );
      put(from, 0, 0.16, new Vector3(0.1, 0.2, 0.74), WOOD);
      put(long, 0, 0.06, new Vector3(0.34, 0.2, 0.96), WOOD);
      for (const side of [-0.48, 0.48]) put(long, side, 0.16, new Vector3(0.26, 0.32, 0.1), IRON);
    }
  }
  return meshOf(blocks);
}

export function meshOf(blocks: readonly Block[]): InstancedMesh | null {
  if (blocks.length === 0) return null;
  const material = new MeshStandardMaterial({ roughness: 0.7 });
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, blocks.length);
  blocks.forEach(({ at, colour }, index) => {
    const [r, g, b] = rgbOf(colour);
    mesh.setMatrixAt(index, at);
    mesh.setColorAt(index, new Color(linear(r), linear(g), linear(b)));
  });
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
