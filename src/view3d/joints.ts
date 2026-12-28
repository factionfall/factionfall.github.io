// Joints that a figure has besides the skeleton of the kit, such as the legs of a horse (ModelDef.joints): each turns like a
// bone of the kit, so that every movement of the kit fits beasts as well.
import { Matrix4, Quaternion, Vector3 } from "three";
import type { ModelDef } from "../story/model.ts";
import type { KitBone } from "./kit.ts";

/** Head to foot, in units of the kit. */
const TALL = 2.3;
const ONE = new Vector3(1, 1, 1);

/** The bones of the kit, and after them those of the figure alone. `like`: the bone that this one turns with. */
export type Joint = KitBone & { readonly like?: number };

export function skeletonOf(bones: readonly KitBone[], { joints = [] }: ModelDef): readonly Joint[] {
  const indexOf = (name: string) => {
    const index = bones.findIndex((bone) => bone.name === name);
    if (index < 0) throw new Error(`The kit has no bone "${name}"`);
    return index;
  };
  return [
    ...bones,
    ...joints.map(({ name, parent, at, like }): Joint => {
      const [on, model] = [indexOf(parent), indexOf(like)];
      const { turn } = bones[model] as KitBone;
      const rest = new Matrix4()
        .fromArray([...(bones[on] as KitBone).inverse])
        .invert()
        .multiply(new Matrix4().compose(new Vector3(...at), new Quaternion(...turn), ONE));
      return { name, parent: on, at, turn, inverse: rest.invert().toArray(), like: model };
    }),
  ];
}

/** From a place seen from the joint into the figure at rest. Joints of its own look upright, however the bone is turned. */
export function restOf(joint: Joint): Matrix4 {
  const rest = new Matrix4().fromArray([...joint.inverse]).invert();
  return joint.like === undefined
    ? rest
    : new Matrix4().setPosition(new Vector3().setFromMatrixPosition(rest));
}

/** 1 = as high as a figure of the kit. */
export const highOf = ({ size: [, high] = [1, 1], lift = 0 }: ModelDef): number => high * (1 + lift / TALL);

const LIMBS = /arm|wrist|hand|leg/;
/** How far it reaches to the sides with what it has on its body, in units of the kit. Arms and weapons do not count. */
export function wideOf({ size: [wide] = [1, 1], extra = [] }: ModelDef): number {
  const reach = extra.flatMap((part) => {
    if (LIMBS.test(part.bone ?? "")) return [];
    if (part.shape === "plate") return part.points.map(([x]) => Math.abs(x));
    if (part.shape === "ball" || part.shape === "box") return [Math.abs(part.at[0]) + part.size[0]];
    return [Math.abs(part.from[0]), Math.abs(part.to[0])];
  });
  return wide * Math.max(0.5, ...reach);
}
