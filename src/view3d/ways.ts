// Roads over the land of a campaign: a trodden band from hex to hex that bends where the way does.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { fromOffset } from "../core/hex.ts";
import type { RealmDef } from "../story/realm.ts";
import type { TerrainLook } from "../story/types.ts";
import { linear, mix, type Rgb, rgbOf } from "./paint.ts";
import { spaceAt } from "./space.ts";
import { PATTERN, surfaceOf } from "./surfaces.ts";

export type Ways = NonNullable<RealmDef["roads"]>["ways"];

/** Places along one bend. */
const FINE = 8;
/** From its middle to its edge, and how high above the ground: the dark border lies below, so that crossings stay open. */
const LAYERS = [
  { wide: 0.34, high: 0.02, dark: 0.55 },
  { wide: 0.26, high: 0.035, dark: 0 },
] as const;

/** Through the middle of its first and its last hex, and round in between. */
export function courseOf(way: Ways[number]): Vector3[] {
  const middles = way.map(([column, row]) => spaceAt(fromOffset(column, row), 0));
  const [first, last] = [middles[0], middles.at(-1)];
  if (!first || !last) return [];
  const between = middles.slice(1).map((one, index) => one.clone().lerp(middles[index] ?? one, 0.5));
  const bends = between.slice(1).flatMap((to, index) => {
    const [from, over] = [between[index] ?? to, middles[index + 1] ?? to];
    return Array.from({ length: FINE }, (_, step) => {
      const part = (step + 1) / FINE;
      return from.clone().lerp(over, part).lerp(over.clone().lerp(to, part), part);
    });
  });
  return [first, ...between.slice(0, 1), ...bends, last];
}

export function waysOf(ways: Ways, look: TerrainLook): Group {
  const group = new Group();
  const { fill, line, surface = "plain" } = look;
  const picture = surfaceOf(surface);
  for (const { wide, high, dark } of LAYERS) {
    const [places, uvs, colours]: number[][] = [[], [], []];
    const [r, g, b]: Rgb = mix(rgbOf(fill), rgbOf(line), dark);
    for (const course of ways.map(courseOf)) {
      const edges = course.map((place, index) => {
        const along = (course[index + 1] ?? place).clone().sub(course[index - 1] ?? place);
        const across = new Vector3(along.z, 0, -along.x).setLength(wide);
        const middle = place.clone().setY(high);
        return [middle.clone().add(across), middle.clone().sub(across)] as const;
      });
      edges.slice(1).forEach(([c, d], index) => {
        const [a, b2] = edges[index] ?? [c, d];
        for (const { x, y, z } of [a, b2, c, c, b2, d]) {
          places?.push(x, y, z);
          uvs?.push(x / PATTERN, z / PATTERN);
          colours?.push(linear(r), linear(g), linear(b));
        }
      });
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(places ?? [], 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(uvs ?? [], 2));
    geometry.setAttribute("color", new Float32BufferAttribute(colours ?? [], 3));
    geometry.computeVertexNormals();
    const mesh = new Mesh(
      geometry,
      new MeshStandardMaterial({ vertexColors: true, roughness: 1, map: picture }),
    );
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
