// Obstacles on the board, and the one that is rolling or falling over.
import { type BufferGeometry, Group, Mesh, Quaternion, Vector3 } from "three";
import type { BattleState } from "../core/battle/state.ts";
import { DIRECTIONS, type Hex, hexKey } from "../core/hex.ts";
import type { FieldMap } from "../core/map.ts";
import type { FlyingDef, ModelsLook, ThingDef } from "../story/model.ts";
import type { Frame } from "../view/frame.ts";
import { CHEST } from "./effects.ts";
import type { Kit } from "./kit.ts";
import { contactOf } from "./light.ts";
import { metalTest, mixedMaterial } from "./material.ts";
import { chance } from "./paint.ts";
import { railsFrom, turnTowards } from "./rails.ts";
import { spaceAt, spaceOf } from "./space.ts";
import { thingGeometry } from "./thing.ts";

/** How far the dark spot under an obstacle looks out from under it. */
const SPREAD = 0.45;
const NOWHERE = new Vector3();

type Shape = { readonly geometry: BufferGeometry; readonly radius: number };

/** No id of an obstacle looks like this. */
const inAir = (id: string) => `${id} in the air`;
const emptied = (id: string) => `${id} without it`;

/** The obstacle with which a beat begins. */
export function sourceOf(frame: Frame | null): { readonly obstacle: string; readonly hex: Hex } | null {
  const lead = frame?.beat.events[0];
  return lead && "obstacle" in lead && "hex" in lead ? lead : null;
}

export class Things {
  readonly group = new Group();
  private readonly kit: Kit;
  private readonly defs: Readonly<Record<string, ThingDef>>;
  private readonly isMetal: ReturnType<typeof metalTest>;
  private readonly heightOf: (hex: Hex) => number;
  private readonly material = mixedMaterial();
  private readonly shapes = new Map<string, Shape>();
  private shown: BattleState["obstacles"] | null = null;
  private readonly standing = new Map<string, Mesh>();
  private readonly homes = new Map<string, Vector3>();
  private rolling: Mesh | null = null;
  private falling: Mesh | null = null;
  private flying: Mesh | null = null;
  /** Whose place is empty as long as something flies, and what it looks like otherwise. */
  private bare: { readonly mesh: Mesh; readonly geometry: BufferGeometry } | null = null;
  private readonly flights: Readonly<Record<string, FlyingDef>>;
  private readonly rails: ReadonlySet<string>;

  constructor(
    kit: Kit,
    { obstacles, flying = {}, metals = [] }: ModelsLook,
    heightOf: (hex: Hex) => number,
    rails: ReadonlySet<string> = new Set(),
  ) {
    this.rails = rails;
    this.kit = kit;
    this.flights = flying;
    const parts = Object.entries(flying).flatMap(([id, { thing, bare }]) => [
      [inAir(id), thing] as const,
      ...(bare ? [[emptied(id), bare] as const] : []),
    ]);
    this.defs = { ...obstacles, ...Object.fromEntries(parts) };
    this.isMetal = metalTest(metals);
    this.heightOf = heightOf;
  }

  /** `shifts`: how far those are from their hex that drift just now. */
  show(
    { obstacles, board }: BattleState,
    frame: Frame | null,
    shifts: ReadonlyMap<string, Vector3> = new Map(),
  ): void {
    if (obstacles !== this.shown) {
      this.shown = obstacles;
      this.group.remove(...this.standing.values());
      this.standing.clear();
      this.homes.clear();
      for (const [key, id] of Object.entries(obstacles)) {
        const hex = board[key as keyof typeof board]?.hex;
        if (!hex) continue;
        const mesh = this.meshOf(id);
        mesh.position.copy(spaceAt(hex, this.heightOf(hex)));
        mesh.rotation.y = this.defs[id]?.wheels ? this.alongRails(board, hex) : this.turnOf(id, hex);
        const { max } = this.shapeOf(id).geometry.boundingBox ?? { max: new Vector3(1, 1, 1) };
        mesh.add(contactOf(max.x + SPREAD, max.z + SPREAD));
        this.standing.set(key, mesh);
        this.homes.set(key, mesh.position.clone());
        this.group.add(mesh);
      }
    }
    for (const [key, mesh] of this.standing) {
      const home = this.homes.get(key);
      if (home) mesh.position.copy(home).add(shifts.get(key) ?? NOWHERE);
    }
    this.fly(frame);
    const { rolling } = frame ?? {};
    if (!rolling) {
      if (this.rolling) this.group.remove(this.rolling);
      this.rolling = null;
      for (const mesh of this.standing.values()) mesh.visible = true;
      this.fall(frame?.falling ?? null);
      return;
    }
    const { obstacle, from, goal: end, at, towards, part, steps } = rolling;
    const start = this.standing.get(hexKey(from));
    // From the middle of its way on the battle is already the one after it: there it stands at the end as well
    for (const mesh of [start, this.standing.get(hexKey(end))]) if (mesh) mesh.visible = false;
    if (!this.rolling) {
      this.rolling = this.meshOf(obstacle);
      if (this.defs[obstacle]?.wheels) this.rolling.rotation.y = start?.rotation.y ?? 0;
      this.group.add(this.rolling);
    }
    if (this.defs[obstacle]?.wheels) {
      const now = spaceOf(at);
      // It follows the bends, and looks the way it goes
      const gone = now.clone().sub(this.rolling.position).setY(0).length();
      if (part > 0 && gone > 0.02 && gone < 3)
        this.rolling.rotation.y = turnTowards(this.rolling.position, now);
      this.rolling.position.copy(now);
      return;
    }
    // On its side, turning around the axis across its way
    const { radius } = this.shapeOf(obstacle);
    const goal = spaceOf(towards);
    const way = goal.sub(spaceAt(from, this.heightOf(from))).setY(0);
    const across = new Vector3(way.z, 0, -way.x).normalize();
    const lying = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), across);
    const angle = (way.length() * part) / radius;
    this.rolling.quaternion.setFromAxisAngle(across, angle).multiply(lying);
    this.rolling.position.copy(spaceOf(at));
    this.rolling.position.y += radius + 0.12 * Math.abs(Math.sin(part * steps * Math.PI));
    // It stands on its foot, but turns around its middle
    const { max, min } = this.shapeOf(obstacle).geometry.boundingBox ?? { max: goal, min: goal };
    this.rolling.position.addScaledVector(across, -(max.y - min.y) / 2);
  }

  /** Around its foot, and it stays on the ground until the next one falls. */
  private fall(falling: Frame["falling"]): void {
    if (this.falling) this.group.remove(this.falling);
    this.falling = null;
    if (!falling) return;
    const { obstacle, foot, towards, part } = falling;
    const start = this.standing.get(hexKey(foot));
    if (start) start.visible = false;
    const mesh = this.meshOf(obstacle);
    const place = spaceAt(foot, this.heightOf(foot));
    const way = spaceOf(towards).sub(place).setY(0).normalize();
    const across = new Vector3(way.z, 0, -way.x);
    const upright = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), this.turnOf(obstacle, foot));
    mesh.quaternion.setFromAxisAngle(across, (part * Math.PI) / 2).multiply(upright);
    // On its side it lies on its edge, not with its middle in the ground
    const { radius } = this.shapeOf(obstacle);
    mesh.position.copy(place).addScaledVector(way, part * radius);
    mesh.position.y += part * radius;
    this.falling = mesh;
    this.group.add(mesh);
  }

  /** What somebody has set off or thrown, as long as it is on its way. */
  private fly(frame: Frame | null): void {
    const last = this.flying?.position;
    if (this.flying) this.group.remove(this.flying);
    if (this.bare) this.bare.mesh.geometry = this.bare.geometry;
    this.flying = null;
    this.bare = null;
    const source = sourceOf(frame);
    const def = source && this.flights[source.obstacle];
    if (!frame?.shot || !def) return;
    const mesh = this.meshOf(inAir(source.obstacle));
    const from = last ?? spaceAt(source.hex, this.heightOf(source.hex));
    mesh.position.copy(spaceOf(frame.shot));
    mesh.position.y += CHEST;
    // A model looks to the front, and that is a quarter of a turn from its right side
    mesh.rotation.y = def.spins
      ? -frame.time * def.spins * 2 * Math.PI
      : turnTowards(from, mesh.position) + Math.PI / 2;
    this.flying = mesh;
    this.group.add(mesh);
    const stand = this.standing.get(hexKey(source.hex));
    if (!def.bare || !stand) return;
    this.bare = { mesh: stand, geometry: stand.geometry };
    stand.geometry = this.shapeOf(emptied(source.obstacle)).geometry;
  }

  private alongRails(board: BattleState["board"], hex: Hex): number {
    const fields = new Map(Object.entries(board)) as unknown as FieldMap;
    const step = DIRECTIONS[railsFrom(fields, this.rails, hex)[0] ?? 0] ?? { q: 1, r: 0 };
    return turnTowards(spaceAt(hex, 0), spaceAt({ q: hex.q + step.q, r: hex.r + step.r }, 0));
  }

  private turnOf(id: string, { q, r }: Hex): number {
    const turn = this.defs[id]?.turn;
    return turn === undefined ? chance(q, r, 9) * 2 * Math.PI : (turn * Math.PI) / 180;
  }

  private meshOf(id: string): Mesh {
    const mesh = new Mesh(this.shapeOf(id).geometry, this.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  private shapeOf(id: string): Shape {
    const known = this.shapes.get(id);
    if (known) return known;
    const def = this.defs[id];
    if (!def) throw new Error(`There is no model for the obstacle "${id}"`);
    const geometry = thingGeometry(this.kit, def, this.isMetal);
    const { max, min } = geometry.boundingBox ?? { max: new Vector3(1, 1, 1), min: new Vector3() };
    const shape = { geometry, radius: (max.x - min.x) / 2 };
    this.shapes.set(id, shape);
    return shape;
  }
}
