// What lies around a battlefield: a sea of clouds far below, and other small islands that nobody can reach.
import {
  type CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  type Vector3,
} from "three";
import { type Hex, hexKey, neighbours } from "../core/hex.ts";
import type { Field, FieldMap } from "../core/map.ts";
import type { MoodDef } from "../story/model.ts";
import { drawingOf } from "./drawings.ts";
import { groundOf, type Look } from "./ground.ts";
import { chance } from "./paint.ts";

const SIZE = 1024;
/** Rows of clouds from far to near, and how many banks there are in each. */
const ROWS = 9;
const BANKS = 7;
const PUFFS = 11;

const css = (colour: Color, alpha: number) =>
  `${colour.getStyle().slice(0, -1).replace("rgb(", "rgba(")},${alpha})`;

/** Goes round with the view, so it fits to itself at the sides. Near clouds are larger and darker: texts lie over them. */
export function cloudsOf({ background, haze, sun }: MoodDef): CanvasTexture {
  const night = new Color(background);
  const light = new Color(haze);
  const texture = drawingOf(SIZE, (pen) => {
    const sea = pen.createLinearGradient(0, 0, 0, SIZE);
    sea.addColorStop(0, css(night.clone().lerp(light, 0.36), 1));
    sea.addColorStop(0.4, css(night.clone().lerp(light, 0.1), 1));
    sea.addColorStop(1, css(night.clone().multiplyScalar(0.5), 1));
    pen.fillStyle = sea;
    pen.fillRect(0, 0, SIZE, SIZE);
    for (let row = 0; row < ROWS; row++) {
      const down = (row + 0.5) / ROWS;
      const large = SIZE * (0.022 + 0.075 * down);
      const body = night.clone().lerp(light, 0.44 - 0.28 * down);
      const top = body.clone().lerp(new Color(sun.colour), 0.34 - 0.2 * down);
      for (let bank = 0; bank < BANKS; bank++) {
        const by = (salt: number) => chance(row, bank, salt);
        if (by(71) < 0.3) continue;
        const [x, y] = [((bank + by(72)) / BANKS) * SIZE, (down ** 1.35 + 0.05 * by(73)) * SIZE];
        for (let puff = 0; puff < PUFFS; puff++) {
          const along = puff / (PUFFS - 1) - 0.5;
          const lift = chance(puff, row * BANKS + bank, 74);
          const radius = large * (1.15 - 1.5 * Math.abs(along)) * (0.6 + 0.6 * lift);
          const at = [x + along * 6.4 * large, y - (0.55 - Math.abs(along)) * lift * 1.3 * large] as const;
          for (const shift of [-SIZE, 0, SIZE]) puffAt(pen, at[0] + shift, at[1], radius, top, body);
        }
      }
    }
  });
  texture.wrapS = RepeatWrapping;
  return texture;
}

/** Lit from above, and its foot is lost in the haze. */
function puffAt(
  pen: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  top: Color,
  body: Color,
): void {
  if (radius <= 0 || x + radius < 0 || x - radius > SIZE) return;
  const ball = pen.createRadialGradient(x - radius * 0.2, y - radius * 0.4, 0, x, y, radius);
  ball.addColorStop(0, css(top, 0.62));
  ball.addColorStop(0.5, css(body, 0.42));
  ball.addColorStop(1, css(body, 0));
  pen.fillStyle = ball;
  pen.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

const MANY = 9;
/** Of the haze that lies between the field and them. */
const HAZY = 0.4;
const HOME: Hex = { q: 0, r: 0 };

/** Other islands, lower than the field and out of its way. `ground`: the field they look like. `radius`: of the field. */
export function isletsOf(ground: FieldMap, look: Look, middle: Vector3, radius: number, haze: Color): Group {
  const group = new Group();
  const terrain = commonest(ground, look);
  for (let index = 0; index < MANY; index++) {
    const by = (salt: number) => chance(index, MANY, salt);
    const hexes = [HOME, ...neighbours(HOME).filter((_, side) => chance(index, side, 61) < 0.45)];
    const fields = new Map<string, Field>(
      hexes.map((hex, at) => [
        hexKey(hex),
        { hex, terrain, height: at === 0 && by(62) < 0.5 ? 1 : 0 } as Field,
      ]),
    );
    const islet = groundOf(fields as FieldMap, look, () => false);
    const angle = ((index + 0.7 * by(63)) / MANY) * 2 * Math.PI;
    const away = radius * (1.35 + 0.9 * by(64));
    islet.position.set(Math.sin(angle) * away, -4 - 7 * by(65), Math.cos(angle) * away).add(middle);
    islet.rotation.y = by(66) * Math.PI;
    islet.scale.setScalar(0.45 + 0.4 * by(67));
    islet.traverse((one) => {
      one.castShadow = false;
      one.receiveShadow = false;
      // The haze of the field goes by its far edge and would swallow them
      if (!(one instanceof Mesh && one.material instanceof MeshStandardMaterial)) return;
      one.material.fog = false;
      one.material.color.multiplyScalar(1 - HAZY);
      one.material.emissive.copy(haze).multiplyScalar(HAZY);
    });
    group.add(islet);
  }
  return group;
}

/** Out of their own: nobody has to know how they were made. */
export function dropIslets(group: Group): void {
  group.traverse((one) => {
    if (one instanceof Mesh) one.geometry.dispose();
  });
}

function commonest(fields: FieldMap, { terrain }: Look): string {
  const counts = new Map<string, number>();
  // A pond alone is no island
  for (const { terrain: id } of fields.values())
    counts.set(id, (counts.get(id) ?? 0) + (terrain[id]?.shiny ? 0.01 : 1));
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}
