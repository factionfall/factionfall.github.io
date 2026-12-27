// A small stage for the title screen: figures of a story come in, do something silly and leave again. Who does what when
// follows from skit.ts; here it is only drawn.
import { ACESFilmicToneMapping, Group, Mesh, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { fromOffset, hexKey } from "../core/hex.ts";
import type { ModelsLook, MoodDef } from "../story/model.ts";
import type { ActorDef, SkitDef } from "../story/skit.ts";
import type { Theme } from "../story/types.ts";
import type { Point } from "../view/hexLayout.ts";
import { defsOf } from "./effects.ts";
import { Figure } from "./figure.ts";
import { Geometries } from "./geometries.ts";
import { groundOf } from "./ground.ts";
import type { Kit } from "./kit.ts";
import { contactOf, Light } from "./light.ts";
import { metalTest, mixedMaterial } from "./material.ts";
import { Particles, puffAt } from "./particles.ts";
import { pace, qualityOf } from "./quality.ts";
import { frightened, nextSkit, type Role, roleAt, shakeAt } from "./skit.ts";
import { spaceAt } from "./space.ts";
import { thingGeometry } from "./thing.ts";

export type TheatreOptions = {
  readonly kit: Kit;
  readonly models: ModelsLook;
  readonly theme: Theme;
  /** Nothing moves: a picture of one moment. */
  readonly still: boolean;
  /** The ground trembles, 0 to 1. */
  readonly onShake: (strength: number) => void;
  /** For scripts and tests: only this one, by its id. */
  readonly only?: string | undefined;
};

/** So much has to be seen on every screen: from side to side, and from the ground to the signs. */
const SEEN = { wide: 10.6, high: 4.7 };
/** Below the feet. */
const UNDER = 1;
const VIEW = 20;
/** The eye looks down a little, in radians. */
const DOWN = 0.2;
const COLUMNS = 13;
/** Milliseconds between two scenes. */
const REST = 700;
/** Taps on the same one until it falls over. */
const PATIENCE = 3;
const HEAD = 2.55;

type Player = {
  readonly body: Group;
  readonly figure: Figure | null;
  readonly shadow: Mesh;
  /** Half of its height: it turns over around its middle. */
  readonly middle: number;
  readonly sign: HTMLElement;
};
type Fright = { readonly who: string; age: number; readonly falls: boolean };

export class Theatre {
  private readonly options: TheatreOptions;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(VIEW, 1, 1, 120);
  private readonly light: Light;
  private readonly particles = new Particles();
  private readonly geometries: Geometries;
  private readonly material = mixedMaterial();
  private readonly signs = document.createElement("div");
  private readonly players = new Map<string, Player>();
  private readonly seen: SkitDef[] = [];
  private skit: SkitDef | null = null;
  private now = 0;
  private fright: Fright | null = null;
  private readonly taps = new Map<string, number>();
  private shook = 0;
  private size = { width: 1, height: 1 };

  constructor(parent: HTMLElement, options: TheatreOptions) {
    this.options = options;
    const { kit, models, theme } = options;
    this.geometries = new Geometries(kit, models);
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.signs.className = "signs";
    parent.append(this.renderer.domElement, this.signs);

    const { ground = "", mood } = models.skits ?? {};
    const fields = [-1, 0, 1].flatMap((row) =>
      Array.from({ length: COLUMNS }, (_, column) => fromOffset(column - (COLUMNS >> 1), row)),
    );
    const map = new Map(fields.map((hex) => [hexKey(hex), { hex, terrain: ground, height: 0 }]));
    const light = models.moods?.[mood ?? ""] ?? plainMood(theme);
    const colours = { ...theme.colours, background: light.background };
    this.scene.add(
      groundOf(map, { ...theme, colours }, () => false),
      this.particles.points,
    );
    const corners = fields.map((hex) => spaceAt(hex, 0));
    this.light = new Light(this.renderer, this.scene, corners, light);
    this.light.set({ ...qualityOf("auto", pace.step()), shadows: 1024 });
    // The page shines through where nothing is
    this.scene.background = null;
    this.scene.fog = null;
    this.begin();
  }

  resize(width: number, height: number): void {
    if (width < 1 || height < 1) return;
    this.size = { width, height };
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    const half = Math.tan((VIEW * Math.PI) / 360);
    const high = Math.max(SEEN.high, SEEN.wide / this.camera.aspect);
    const away = high / 2 / half;
    this.camera.position.set(0, high / 2 - UNDER + away * Math.sin(DOWN), away * Math.cos(DOWN));
    this.camera.lookAt(0, high / 2 - UNDER, 0);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.draw(0);
  }

  update(passed: number): void {
    const { fright } = this;
    // Everybody else holds their breath
    if (fright) fright.age += passed;
    else this.now += passed;
    if (this.skit && this.now > this.skit.lasts + REST) this.begin();
    this.draw(passed);
  }

  /** One moment that is a good picture, for whoever has stopped it. */
  showStill(): void {
    if (this.skit) this.showAt(this.skit.still);
  }

  /** For scripts: one moment of a scene. */
  showAt(now: number): void {
    this.now = now;
    this.draw(0);
  }

  private begin(): void {
    const { models, only, still } = this.options;
    const skits = models.skits?.skits ?? [];
    const next = skits.find(({ id }) => id === only) ?? nextSkit(skits, this.seen, still ? 0 : Math.random());
    this.clear();
    this.skit = next;
    this.now = still && next ? next.still : 0;
    if (!next) return;
    this.seen.push(next);
    if (this.seen.length >= skits.length) this.seen.splice(0, this.seen.length - 1);
    for (const [who, actor] of Object.entries(next.cast)) this.players.set(who, this.cast(actor));
  }

  private cast(actor: ActorDef): Player {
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
    this.scene.add(body, shadow);
    return { body, figure, shadow, middle, sign };
  }

  private readonly lengthOf = (clip: string): number =>
    (this.options.kit.clips.get(clip)?.seconds ?? 1) * 1000;

  private roleOf(skit: SkitDef, who: string): Role {
    const role = roleAt(skit, who, this.now, this.lengthOf);
    if (this.fright?.who !== who) return role;
    return frightened(role, this.fright.age, this.fright.falls, this.lengthOf) ?? role;
  }

  private draw(passed: number): void {
    const { skit, fright } = this;
    if (fright && !this.isAfraid(fright)) this.fright = null;
    this.particles.begin();
    if (skit) {
      for (const [who, player] of this.players) this.place(player, this.roleOf(skit, who), skit, who, passed);
      this.puff(skit);
      this.tremble(skit);
    }
    this.particles.end();
    this.renderer.render(this.scene, this.camera);
  }

  private isAfraid({ age, falls }: Fright): boolean {
    return frightened(NOBODY, age, falls, this.lengthOf) !== null;
  }

  private place(player: Player, role: Role, skit: SkitDef, who: string, passed: number): void {
    const { body, figure, shadow, middle, sign } = player;
    const { seen, x, near, high, size, heading, roll, spin, pose, says } = role;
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
      const own = this.options.models.figures[`unit.${skit.cast[who]?.unit}`]?.moves?.idle;
      const idle = own?.clip ?? this.options.models.moves.idle?.clip ?? "";
      const clip = this.options.kit.clips.get(pose?.clip ?? idle);
      const time = pose?.time ?? (this.now / this.lengthOf(idle) + who.length * 0.37) % 1;
      if (clip) figure.pose(pose?.clip ?? idle, clip, time, passed);
      for (const { at, halo } of figure.lights()) this.particles.add(halo, at);
    }
    if (says === null) return;
    if (sign.textContent !== says) sign.textContent = says;
    const over = body.position.clone().setY(high + (figure ? 2 * middle + 0.15 : 2 * middle) * size);
    const { x: left, y: top } = this.screenOf(over);
    // Over a colossus there is no room left
    const lowest = Math.max(top, sign.offsetHeight + 2);
    sign.style.transform = `translate(${left.toFixed(1)}px, ${lowest.toFixed(1)}px) translate(-50%, -100%)`;
  }

  private puff(skit: SkitDef): void {
    const { effects } = this.options.models;
    skit.cues.forEach(({ at, who, puff }, seed) => {
      const age = this.now - at;
      if (puff === undefined || age < 0 || age > 4000) return;
      const unit = skit.cast[who]?.unit ?? null;
      const kind = unit?.replace(/\.\d.*$/, "") ?? null;
      const defs = typeof puff !== "string" ? puff : effects && defsOf(effects, puff, kind);
      const { x, near, high, heading } = roleAt(skit, who, at, this.lengthOf);
      const towards = [Math.sin(heading), Math.cos(heading)] as const;
      const place = new Vector3(x, high, near);
      for (const def of defs ?? [])
        for (const one of puffAt(def, age, { seed, towards })) this.particles.add(one, place);
    });
  }

  private tremble(skit: SkitDef): void {
    const strength = this.options.still ? 0 : shakeAt(skit, this.now);
    if (strength > this.shook + 0.05) this.options.onShake(strength);
    this.shook = strength;
    this.scene.position.y = 0.09 * strength * Math.sin(this.now / 14);
  }

  private screenOf(place: Vector3): Point {
    const { x, y } = place.clone().project(this.camera);
    return { x: ((x + 1) / 2) * this.size.width, y: ((1 - y) / 2) * this.size.height };
  }

  /** Returns whether somebody was there. */
  tap({ x, y }: Point): boolean {
    const { skit } = this;
    if (!skit || this.fright || this.options.still) return false;
    const hit = [...this.players].find(([who, { figure, middle }]) => {
      const role = roleAt(skit, who, this.now, this.lengthOf);
      if (!figure || !role.seen) return false;
      const foot = this.screenOf(new Vector3(role.x, role.high, role.near));
      const top = this.screenOf(new Vector3(role.x, role.high + 2 * middle * role.size, role.near));
      const high = Math.max(44, foot.y - top.y);
      return Math.abs(x - foot.x) < Math.max(24, 0.35 * high) && y < foot.y + 10 && y > foot.y - high - 10;
    });
    if (!hit) return false;
    const [who] = hit;
    const taps = (this.taps.get(who) ?? 0) + 1;
    this.taps.set(who, taps);
    this.fright = { who, age: 0, falls: taps % PATIENCE === 0 };
    return true;
  }

  private clear(): void {
    for (const { body, figure, shadow, sign } of this.players.values()) {
      this.scene.remove(body, shadow);
      figure?.close();
      if (!figure) body.traverse((part) => part instanceof Mesh && part.geometry.dispose());
      sign.remove();
    }
    this.players.clear();
    this.taps.clear();
    this.fright = null;
  }

  close(): void {
    this.clear();
    this.geometries.close();
    this.particles.close();
    this.light.close();
    this.material.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.signs.remove();
  }
}

const NOBODY: Role = {
  ...{ seen: true, x: 0, near: 0, high: 0, size: 1, heading: 0, roll: 0, spin: 0 },
  ...{ pose: null, says: null },
};

const plainMood = ({ colours }: Theme): MoodDef => ({
  ...{ background: colours.background, haze: "#8fb4ff" },
  sun: { colour: "#fff0d2", from: [-14, 26, 12] },
  sky: { above: "#bcd6ff", side: "#f3dfc4", below: "#6b5a48" },
});
