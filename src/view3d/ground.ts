// The ground of a battlefield: an island of hexes, with holes where a chasm is, and small things that grow on it.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { hexKey, neighbours } from "../core/hex.ts";
import type { FieldMap } from "../core/map.ts";
import type { Colour, Surface, Theme } from "../story/types.ts";
import { type CragLook, Crags, fallOf } from "./crag.ts";
import { growthOn } from "./growth.ts";
import { flowing, isLiquid } from "./liquid.ts";
import { mirroring, setMetal } from "./material.ts";
import { chance, linear, mix, type Rgb, rgbOf } from "./paint.ts";
import { rim, STEP, spaceAt } from "./space.ts";
import { PATTERN, patchAt, surfaceOf } from "./surfaces.ts";

/** What an island is made of where nobody says it, and what its rock looks like from close by. */
const ROCK = { colour: "#77614e", surface: "crust" } as const;
/** The edge of each hex slopes down a little: that alone draws the grid. */
const BEVEL = { inset: 0.93, drop: 0.07 };
/** How much of another colour the patches bring that run over several hexes: of the one the story gives, or of the lines. */
const PATCHES = { given: 0.75, plain: 0.16 };
/** Of the light that a corner loses at the foot of something high, and in the furrow between two hexes. */
const CORNER = { foot: 0.42, furrow: 0.2 };
const OUTER = rim();
const INNER = rim(BEVEL.inset);

const BLACK: Rgb = [0, 0, 0];

/** `rock`: what the island is made of. */
export type Look = Pick<Theme, "terrain" | "colours"> & { readonly rock?: Colour | undefined };

/** Between two edges, how much light is left. `rise`: levels that the hex beyond an edge lies higher. */
export function cornerLight(rise: number, otherRise: number): number {
  return 1 - CORNER.foot * Math.min(1, (rise + otherRise) / 2);
}

/** `isDeep`: terrain without a floor. */
export function groundOf(fields: FieldMap, look: Look, isDeep: (terrain: string) => boolean): Group {
  /** One for each kind of surface, because each has a picture of its own. */
  const all = new Map<Surface | "liquid", Lists>();
  const listsOf = (surface: Surface | "liquid") => {
    const known = all.get(surface) ?? empty();
    all.set(surface, known);
    return known;
  };
  let lists = empty();
  let shine = 0;
  const dark = rgbOf(look.colours.background);
  const add = (corners: readonly Vector3[], colours: readonly Rgb[]) => {
    const [a, b, c] = corners as [Vector3, Vector3, Vector3];
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    corners.forEach((corner, index) => {
      lists.places.push(corner.x, corner.y, corner.z);
      lists.normals.push(normal.x, normal.y, normal.z);
      const [r, g, b] = colours[index] ?? dark;
      lists.shine.push(normal.y > 0.5 ? shine : 0);
      lists.colours.push(linear(r), linear(g), linear(b));
      const flat = normal.y > 0.5;
      lists.uvs.push(
        (flat ? corner.x : corner.x + corner.z) / PATTERN,
        (flat ? corner.z : corner.y) / PATTERN,
      );
    });
  };
  const addRock = (corners: readonly Vector3[], colours: readonly Rgb[]) => {
    const before = lists;
    lists = listsOf(ROCK.surface);
    add(corners, colours);
    lists = before;
  };
  const solid = [...fields.values()].filter(({ terrain }) => !isDeep(terrain));
  const crags = new Crags(solid.map(({ hex }) => spaceAt(hex, 0)));
  const rock = rgbOf(look.rock ?? ROCK.colour);
  for (const field of solid) {
    const { hex, height, terrain } = field;
    const {
      fill = "#888888",
      line = "#444444",
      other,
      surface = "plain",
      shiny,
    } = look.terrain[terrain] ?? {};
    shine = shiny ? 1 : 0;
    const liquid = isLiquid(look.terrain[terrain] ?? {});
    lists = listsOf(liquid ? "liquid" : surface);
    const shade = 0.93 + 0.14 * chance(hex.q, hex.r, 1);
    const top = mix(BLACK, rgbOf(fill), shade);
    const second = mix(BLACK, rgbOf(other ?? line), shade);
    const share = other ? PATCHES.given : PATCHES.plain;
    /** The colour of the ground at a place, the same for all hexes that meet there. */
    const tint = ({ x, z }: Vector3) => mix(top, second, share * patchAt(x, z));
    const edge = mix(top, rgbOf(line), 0.45);
    /** Between water and water: the hexes can be counted, but it is one pond. */
    const ripple = mix(top, rgbOf(line), 0.16);
    const wall = mix(top, rgbOf(line), 0.75);
    const middle = spaceAt(hex, height);
    const crag: CragLook = { turf: mix(top, rgbOf(line), 0.25), rock, dark };
    crags.under(spaceAt(hex, 0), crag, addRock);
    const at = ([x, z]: readonly [number, number], y: number) => middle.clone().add(new Vector3(x, y, z));
    const beside = neighbours(hex).map((other) => fields.get(hexKey(other)));
    // Edge by edge, as the corners run: how far the neighbour rises above this one
    const rises = OUTER.map((_, index) => Math.max(0, (beside[(7 - index) % 6]?.height ?? 0) - height));
    const lit = OUTER.map((_, index) => cornerLight(rises[index] ?? 0, rises[(index + 5) % 6] ?? 0));
    for (let index = 0; index < 6; index++) {
      const next = (index + 1) % 6;
      const [inner, innerNext] = [INNER[index], INNER[next]] as const;
      const [outer, outerNext] = [OUTER[index], OUTER[next]] as const;
      if (!inner || !innerNext || !outer || !outerNext) continue;
      const [light, lightNext] = [lit[index] ?? 1, lit[next] ?? 1];
      // Corners run clockwise from the back, neighbours counter-clockwise from the east
      const other = beside[(7 - index) % 6];
      const calm = liquid && other !== undefined && isLiquid(look.terrain[other.terrain] ?? {});
      const border = calm ? ripple : edge;
      const [near, nearNext] = [mix(BLACK, border, light), mix(BLACK, border, lightNext)];
      const furrow = 1 - CORNER.furrow;
      const [deep, deepNext] = [mix(BLACK, near, furrow), mix(BLACK, nearNext, furrow)];
      add(
        [middle, at(innerNext, 0), at(inner, 0)],
        [tint(middle), mix(BLACK, tint(at(innerNext, 0)), lightNext), mix(BLACK, tint(at(inner, 0)), light)],
      );
      const [a, b, c, d] = [
        at(inner, 0),
        at(innerNext, 0),
        at(outerNext, -BEVEL.drop),
        at(outer, -BEVEL.drop),
      ];
      add([a, b, c], [near, nearNext, deepNext]);
      add([a, c, d], [near, deepNext, deep]);
      if (!other || isDeep(other.terrain)) {
        crags.edge(d, c, crag, { turf: add, rock: addRock });
        if (liquid) fallOf(d, c, middle, [mix(top, rgbOf(line), 0.22), mix(top, dark, 0.35)], add);
        continue;
      }
      if (other.height >= height) continue;
      const floor = -(height - other.height) * STEP - BEVEL.drop;
      const [e, f] = [at(outerNext, floor), at(outer, floor)];
      const foot = mix(wall, dark, 0.45);
      add([d, c, e], [wall, wall, foot]);
      add([d, e, f], [wall, foot, foot]);
    }
  }
  const group = new Group();
  for (const [surface, list] of all) group.add(meshOf(surface, list));
  // One after the other: without any, add() would complain
  for (const grown of growthOn(solid, look.terrain)) group.add(grown);
  return group;
}

type Lists = Record<"places" | "normals" | "colours" | "uvs" | "shine", number[]>;
const empty = (): Lists => ({ places: [], normals: [], colours: [], uvs: [], shine: [] });

function meshOf(surface: Surface | "liquid", { places, normals, colours, uvs, shine }: Lists): Mesh {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(places, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colours, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  setMetal(geometry, shine);
  const picture = surfaceOf(surface === "liquid" ? "soft" : surface);
  const material = new MeshStandardMaterial({
    ...{ vertexColors: true, roughness: 0.92 },
    ...{ map: picture, bumpMap: picture, bumpScale: 2 },
  });
  const ground = mirroring(material, "ground");
  const mesh = new Mesh(geometry, surface === "liquid" ? flowing(ground) : ground);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}
