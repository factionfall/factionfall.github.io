// One thing of a story as triangles: a part of the kit, additions of its own, or both.
import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import type { Paint } from "../story/figure.ts";
import type { ThingDef } from "../story/model.ts";
import type { Colour } from "../story/types.ts";
import { addSolid, lightOf } from "./figure.ts";
import type { Kit } from "./kit.ts";
import { type metalTest, setMetal } from "./material.ts";
import { type Rgb, repainting, rgbOf } from "./paint.ts";
import { solid } from "./shapes.ts";

type Solids = Parameters<typeof addSolid>[0];
type IsMetal = ReturnType<typeof metalTest>;

const plain = (paint: Paint): Colour => (paint === "faction" ? "#888888" : paint);

/** Stands on the ground, its middle over the middle of its place. Knows its box. `colourOf`: for its own additions. */
export function thingGeometry(
  kit: Kit,
  def: ThingDef,
  isMetal: IsMetal,
  colourOf: (paint: Paint) => Colour = plain,
): BufferGeometry {
  const lists = { places: [], normals: [], colours: [], metal: [], corners: [] } as Solids;
  if (def.thing) addThing(kit, lists, def, def.thing, isMetal);
  for (const part of def.extra ?? []) {
    const shines = (colour: Rgb) => def.shines === true && isMetal(colour);
    addSolid(lists, solid(part), 0, rgbOf(colourOf(part.paint)), shines);
  }
  const geometry = geometryOf(lists);
  geometry.computeBoundingBox();
  return geometry;
}

/** Out of the kit: painted, in its size, in the middle of its hex and on the ground. */
function addThing(kit: Kit, lists: Solids, def: ThingDef, name: string, isMetal: IsMetal): void {
  const mesh = kit.things.get(name);
  if (!mesh) throw new Error(`The kit has no thing "${name}"`);
  const repaint = repainting(def.paint ?? [], "#888888");
  for (let at = 0; at < mesh.colours.length; at += 3) {
    const [r = 0, g = 0, b = 0] = mesh.colours.subarray(at, at + 3);
    lists.colours.push(...lightOf(repaint([r, g, b])));
    lists.metal.push(def.shines && isMetal([r, g, b]) ? 1 : 0);
  }
  const [wide, high] = typeof def.size === "number" ? [def.size, def.size] : (def.size ?? [1, 1]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(mesh.places, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(mesh.normals, 3));
  geometry.setIndex([...mesh.index]);
  geometry.scale(wide, high, wide);
  if (wide !== high) geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const { max, min } = geometry.boundingBox ?? { max: new Vector3(1, 1, 1), min: new Vector3() };
  geometry.translate(-(max.x + min.x) / 2, -min.y, -(max.z + min.z) / 2);
  for (const value of geometry.getAttribute("position").array) lists.places.push(value);
  for (const value of geometry.getAttribute("normal").array) lists.normals.push(value);
  lists.corners.push(...mesh.index);
}

function geometryOf({ places, normals, colours, metal, corners }: Solids): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(places, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colours, 3));
  setMetal(geometry, metal);
  geometry.setIndex(corners);
  return geometry;
}
