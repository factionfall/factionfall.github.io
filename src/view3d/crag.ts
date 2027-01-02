// What a battlefield looks like where it ends: an island that floats. Turf hangs over the edge, below it rock in layers, and under each
// hex the rock runs to a point.
import { Vector3 } from "three";
import { chance, mix, type Rgb } from "./paint.ts";
import { rim } from "./space.ts";

/** Pieces of each edge: enough that it no longer looks sawn off. */
const PARTS = 3;
/** How far down the turf hangs, at least and at most. */
const TURF = [0.16, 0.5] as const;
/** From where the rock leans inwards. */
const LEDGE = 1.15;
/** How deep the rock goes at the edge, by chance, and what the middle of the island has more. */
const DEPTH = { least: 1.9, more: 1.5, middle: 2.2 };
const TIP = { least: 0.7, more: 2.3 };
const ROUGH = 0.34;
const OUTER = rim();

export type Add = (corners: readonly Vector3[], colours: readonly Rgb[]) => void;
/** `turf`: what grows at the edge. `rock`: what the island is made of. `dark`: what it is lost in. */
export type CragLook = { readonly turf: Rgb; readonly rock: Rgb; readonly dark: Rgb };

/** The same for all hexes that meet at a place, however it was calculated. */
const at = (x: number, z: number, salt: number) => chance(Math.round(x * 16), Math.round(z * 16), salt);

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];

export class Crags {
  private readonly centre: Vector3;
  private readonly reach: number;

  /** `middles`: of all hexes of the island. */
  constructor(middles: readonly Vector3[]) {
    this.centre = middles
      .reduce((sum, middle) => sum.add(middle), new Vector3())
      .divideScalar(Math.max(1, middles.length))
      .setY(0);
    this.reach = Math.max(1, ...middles.map(({ x, z }) => Math.hypot(x - this.centre.x, z - this.centre.z)));
  }

  private depthAt(x: number, z: number): number {
    const inside = 1 - Math.min(1, Math.hypot(x - this.centre.x, z - this.centre.z) / this.reach);
    return DEPTH.least + DEPTH.more * at(x, z, 51) + DEPTH.middle * inside;
  }

  /** A place on the lower rim of the rock, below a place of the edge. `share`: how far down. */
  private rockAt(x: number, z: number, share: number): Vector3 {
    const y = -LEDGE - (this.depthAt(x, z) - LEDGE) * share;
    const lean = 0.05 + 0.07 * share;
    return new Vector3(
      x + (this.centre.x - x) * lean * 0.6 + (at(x, z, 52) - 0.5) * ROUGH,
      y + (at(x, z, 53) - 0.5) * ROUGH,
      z + (this.centre.z - z) * lean * 0.6 + (at(x, z, 54) - 0.5) * ROUGH,
    );
  }

  /** One edge of a hex beyond which there is nothing. `from`, `to`: its ends as they are at the top, the left one first. */
  edge(from: Vector3, to: Vector3, { turf, rock, dark }: CragLook, add: { turf: Add; rock: Add }): void {
    const columns = Array.from({ length: PARTS + 1 }, (_, part) => {
      const top = from.clone().lerp(to, part / PARTS);
      const { x, z } = top;
      const hang = top.clone();
      hang.y -= TURF[0] + (TURF[1] - TURF[0]) * at(x, z, 55);
      // From high ground the rock has a longer way to go
      const ledge = this.rockAt(x, z, 0);
      return { top, hang, ledge, foot: this.rockAt(x, z, 1), tone: 0.86 + 0.28 * at(x, z, 56) };
    });
    const light = mix(rock, WHITE, 0.12);
    const low = mix(mix(BLACK, rock, 0.5), dark, 0.45);
    for (let part = 0; part < PARTS; part++) {
      const [a, b] = [columns[part], columns[part + 1]];
      if (!a || !b) continue;
      const shaded = (colour: Rgb, one: { tone: number }) => mix(BLACK, colour, one.tone);
      const quad = (
        fill: Add,
        corners: readonly [Vector3, Vector3, Vector3, Vector3],
        up: Rgb,
        down: Rgb,
      ) => {
        const [p, q, r, s] = corners;
        const [upA, upB, downA, downB] = [shaded(up, a), shaded(up, b), shaded(down, a), shaded(down, b)];
        fill([p, q, r], [upA, upB, downB]);
        fill([p, r, s], [upA, downB, downA]);
      };
      quad(add.turf, [a.top, b.top, b.hang, a.hang], turf, mix(BLACK, turf, 0.62));
      quad(add.rock, [a.hang, b.hang, b.ledge, a.ledge], light, rock);
      quad(add.rock, [a.ledge, b.ledge, b.foot, a.foot], rock, low);
    }
  }

  /** The rock under one hex. Only seen between the points of those in front of it. */
  under(middle: Vector3, { rock, dark }: CragLook, add: Add): void {
    const { x, z } = middle;
    const tip = this.rockAt(x, z, 1);
    tip.y -= TIP.least + TIP.more * at(x, z, 57);
    const [side, point] = [mix(mix(BLACK, rock, 0.5), dark, 0.45), mix(mix(BLACK, rock, 0.4), dark, 0.75)];
    const around = OUTER.flatMap((corner, index) => {
      const next = OUTER[(index + 1) % 6] ?? corner;
      return Array.from({ length: PARTS }, (_, part) => {
        const share = part / PARTS;
        const [dx, dz] = [0, 1].map(
          (axis) => (corner[axis] ?? 0) + ((next[axis] ?? 0) - (corner[axis] ?? 0)) * share,
        ) as [number, number];
        return this.rockAt(x + dx, z + dz, 1);
      });
    });
    around.forEach((place, index) => {
      add([place, around[(index + 1) % around.length] ?? place, tip], [side, side, point]);
    });
  }
}

/** So deep a fall goes, and so far it shoots out over the edge. The water itself decides where it breaks up. */
const FALL = [
  [0, 0],
  [0.14, 0.3],
  [0.2, 4.6],
] as const;

/** Water that runs over an edge, in front of the rock. */
export function fallOf(
  from: Vector3,
  to: Vector3,
  middle: Vector3,
  [high, low]: readonly [Rgb, Rgb],
  add: Add,
): void {
  const at = (end: Vector3, [out, down]: readonly [number, number]) =>
    new Vector3(end.x + (end.x - middle.x) * out, end.y - down, end.z + (end.z - middle.z) * out);
  FALL.slice(1).forEach((step, index) => {
    const before = FALL[index] ?? step;
    const [a, b, c, d] = [at(from, before), at(to, before), at(to, step), at(from, step)];
    const end = index === 0 ? high : low;
    add([a, b, c], [high, high, end]);
    add([a, c, d], [high, end, end]);
  });
}
