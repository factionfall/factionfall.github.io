// Those who play a scene (skit.ts): their figures, shadows, signs and sparks. On the title screen and on the battlefield.
import { Group, Mesh, Vector3 } from "three";
import type { ModelsLook } from "../story/model.ts";
import type { ActorDef, SkitDef } from "../story/skit.ts";
import type { Theme } from "../story/types.ts";
import type { Point } from "../view/hexLayout.ts";
import { defsOf } from "./effects.ts";
import { Figure } from "./figure.ts";
import { Geometries } from "./geometries.ts";
import type { Kit } from "./kit.ts";
import { contactOf } from "./light.ts";
import { metalTest, mixedMaterial } from "./material.ts";
import { Particles, puffAt } from "./particles.ts";
import { type Role, roleAt } from "./skit.ts";
import { thingGeometry } from "./thing.ts";

export type TroupeOptions = {
  readonly kit: Kit;
  readonly models: ModelsLook;
  readonly theme: Theme;
  readonly screenOf: (place: Vector3) => Point;
  /** How far from the middle the ground ends. Whoever goes further is gone. Missing: outside of the picture. */
  readonly edge?: number;
};

type Player = {
  readonly body: Group;
  readonly figure: Figure | null;
  readonly shadow: Mesh;
  /** Half of its height: it turns over around its middle. */
  readonly middle: number;
  readonly sign: HTMLElement;
};

const HEAD = 2.55;
/** Milliseconds that sparks are looked after. */
const SPARKS = 4000;

export class Troupe {
  /** Its origin is the middle of the scene. */
  readonly group = new Group();
  /** Not in the group: sparks know their place in the world. */
  readonly particles = new Particles();
  readonly signs = document.createElement("div");
  readonly players = new Map<string, Player>();
  private readonly options: TroupeOptions;
  private readonly geometries: Geometries;
  private readonly material = mixedMaterial();

  constructor(options: TroupeOptions) {
    this.options = options;
    this.geometries = new Geometries(options.kit, options.models);
    this.signs.className = "signs";
  }

  readonly lengthOf = (clip: string): number => (this.options.kit.clips.get(clip)?.seconds ?? 1) * 1000;

  cast({ cast }: SkitDef): void {
    this.clear();
    for (const [who, actor] of Object.entries(cast)) this.players.set(who, this.playerOf(actor));
  }

  private playerOf(actor: ActorDef): Player {
    const { kit, models, theme } = this.options;
    const body = new Group();
    const sign = document.createElement("span");
    sign.hidden = true;
    this.signs.append(sign);
    let figure: Figure | null = null;
    let [middle, wide] = [1, 0.8];
    if (actor.unit !== undefined) {
      const model = `unit.${actor.unit}`;
      const def = models.figures[model];
      if (!def) throw new Error(`There is no model for "${model}"`);
      const colour = theme.factions[actor.faction ?? ""]?.colour ?? theme.colours.muted;
      figure = new Figure(kit, this.geometries.of(model, colour), def);
      wide *= def.size?.[0] ?? 1;
      middle = (HEAD / 2) * (def.size?.[1] ?? 1);
      body.add(figure.body);
      figure.body.position.y = -middle;
    } else {
      const { thing = "" } = actor;
      const def = typeof thing === "string" ? models.obstacles[thing] : thing;
      if (!def) throw new Error(`There is no model for "${thing}"`);
      const mesh = new Mesh(thingGeometry(kit, def, metalTest(models.metals ?? [])), this.material);
      const box = mesh.geometry.boundingBox;
      middle = ((box?.max.y ?? 1) + (box?.min.y ?? 0)) / 2;
      wide = 0.45 + (box?.max.x ?? 0.5);
      if (typeof thing === "string") mesh.rotation.y = ((def.turn ?? 0) * Math.PI) / 180;
      mesh.position.y = -middle;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      body.add(mesh);
    }
    const shadow = contactOf(wide, wide);
    this.group.add(body, shadow);
    return { body, figure, shadow, middle, sign };
  }

  /** One moment of the scene. `passed`: milliseconds since the last one. */
  draw(skit: SkitDef, now: number, passed: number, roleOf: (who: string) => Role): void {
    this.particles.begin();
    for (const [who, player] of this.players)
      this.place(player, roleOf(who), skit.cast[who], who, now, passed);
    this.puff(skit, now);
    this.particles.end();
  }

  private place(
    player: Player,
    role: Role,
    actor: ActorDef | undefined,
    who: string,
    now: number,
    passed: number,
  ): void {
    const { body, figure, shadow, middle, sign } = player;
    const { x, near, high, heading, roll, spin, pose, says } = role;
    const { edge = Number.POSITIVE_INFINITY, models, kit } = this.options;
    // At the end of the ground there is nothing to hide behind: there they become small
    const size = role.size * Math.min(1, Math.max(0, edge - Math.abs(x)));
    const seen = role.seen && size > 0;
    body.visible = seen;
    shadow.visible = seen;
    sign.hidden = !seen || says === null;
    if (!seen) return;
    body.position.set(x, high + middle * size, near);
    body.scale.setScalar(size);
    body.rotation.set(0, heading + spin, -roll, "ZYX");
    shadow.position.set(x, 0.05, near);
    // Whoever is in the air has a smaller shadow
    shadow.scale.setScalar(size / (1 + 0.5 * high));
    if (figure) {
      const own = models.figures[`unit.${actor?.unit}`]?.moves?.idle;
      const idle = own?.clip ?? models.moves.idle?.clip ?? "";
      const clip = kit.clips.get(pose?.clip ?? idle);
      const time = pose?.time ?? (now / this.lengthOf(idle) + who.length * 0.37) % 1;
      if (clip) figure.pose(pose?.clip ?? idle, clip, time, passed);
      for (const { at, halo } of figure.lights()) this.particles.add(halo, at);
    }
    if (says === null) return;
    if (sign.textContent !== says) sign.textContent = says;
    const over = new Vector3(x, high + (figure ? 2 * middle + 0.15 : 2 * middle) * size, near);
    const { x: left, y: top } = this.options.screenOf(over.add(this.group.position));
    // Over a colossus there is no room left
    const lowest = Math.max(top, sign.offsetHeight + 2);
    sign.style.transform = `translate(${left.toFixed(1)}px, ${lowest.toFixed(1)}px) translate(-50%, -100%)`;
  }

  private puff(skit: SkitDef, now: number): void {
    const { effects } = this.options.models;
    skit.cues.forEach(({ at, who, puff }, seed) => {
      const age = now - at;
      if (puff === undefined || age < 0 || age > SPARKS) return;
      const unit = skit.cast[who]?.unit ?? null;
      const kind = unit?.replace(/\.\d.*$/, "") ?? null;
      const defs = typeof puff !== "string" ? puff : effects && defsOf(effects, puff, kind);
      const { x, near, high, heading } = roleAt(skit, who, at, this.lengthOf);
      const towards = [Math.sin(heading), Math.cos(heading)] as const;
      const place = new Vector3(x, high, near).add(this.group.position);
      for (const def of defs ?? [])
        for (const one of puffAt(def, age, { seed, towards })) this.particles.add(one, place);
    });
  }

  clear(): void {
    for (const { body, figure, shadow, sign } of this.players.values()) {
      this.group.remove(body, shadow);
      figure?.close();
      if (!figure) body.traverse((part) => part instanceof Mesh && part.geometry.dispose());
      sign.remove();
    }
    this.players.clear();
  }

  close(): void {
    this.clear();
    this.geometries.close();
    this.particles.close();
    this.material.dispose();
    this.signs.remove();
  }
}
