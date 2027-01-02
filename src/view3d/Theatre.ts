// A small stage for the title screen: figures of a story come in, do something silly and leave again. Who does what when
// follows from skit.ts; here it is only drawn.
import { ACESFilmicToneMapping, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { fromOffset, hexKey } from "../core/hex.ts";
import type { ModelsLook } from "../story/model.ts";
import type { SkitDef } from "../story/skit.ts";
import type { Theme } from "../story/types.ts";
import type { Point } from "../view/hexLayout.ts";
import { groundOf } from "./ground.ts";
import type { Kit } from "./kit.ts";
import { Light, plainMood } from "./light.ts";
import { pace, qualityOf } from "./quality.ts";
import { frightened, nextSkit, type Role, roleAt, shakeAt } from "./skit.ts";
import { isletsOf } from "./sky.ts";
import { spaceAt } from "./space.ts";
import { Troupe } from "./Troupe.ts";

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
const SEEN = { wide: 10.6, high: 7.6 };
/** Below the feet: the rock of the island. */
const UNDER = 2.7;
const VIEW = 20;
/** The eye looks down a little, in radians. */
const DOWN = 0.2;
const COLUMNS = 17;
/** The middle of the other islands. */
const FAR = new Vector3(0, 7, -12);
/** Milliseconds between two scenes. */
const REST = 700;
/** Taps on the same one until it falls over. */
const PATIENCE = 3;

type Fright = { readonly who: string; age: number; readonly falls: boolean };

export class Theatre {
  private readonly options: TheatreOptions;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(VIEW, 1, 1, 120);
  private readonly light: Light;
  private readonly troupe: Troupe;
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
    this.troupe = new Troupe({ kit, models, theme, screenOf: (place) => this.screenOf(place) });
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    parent.append(this.renderer.domElement, this.troupe.signs);
    // After the listener of three.js
    this.renderer.domElement.addEventListener("webglcontextrestored", () => {
      this.light.restore();
      this.draw(0);
    });

    const { ground = "", mood } = models.skits ?? {};
    const fields = [-1, 0, 1].flatMap((row) =>
      Array.from({ length: COLUMNS }, (_, column) => fromOffset(column - (COLUMNS >> 1), row)),
    );
    const map = new Map(fields.map((hex) => [hexKey(hex), { hex, terrain: ground, height: 0 }]));
    const light = models.moods?.[mood ?? ""] ?? plainMood(theme);
    const colours = { ...theme.colours, background: light.background };
    this.scene.add(
      groundOf(map, { ...theme, colours, rock: light.rock }, () => false),
      this.troupe.group,
      this.troupe.particles.points,
    );
    const corners = fields.map((hex) => spaceAt(hex, 0));
    this.light = new Light(this.renderer, this.scene, corners, light);
    this.light.set({ ...qualityOf("auto", pace.step()), shadows: 1024 });
    this.scene.fog = null;
    // Only behind the stage, and high enough to be seen from nearly the side
    const islets = isletsOf(map, { ...theme, colours, rock: light.rock }, FAR, 9, this.light.hazeColour);
    for (const islet of [...islets.children]) if (islet.position.z > FAR.z) islets.remove(islet);
    this.scene.add(islets);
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
    this.light.follow(this.camera);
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
    const wanted = [...skits, ...(models.preludes ?? [])].find(({ id }) => id === only);
    const next = wanted ?? nextSkit(skits, this.seen, still ? 0 : Math.random());
    this.clear();
    this.skit = next;
    this.now = still && next ? next.still : 0;
    if (!next) return;
    this.seen.push(next);
    if (this.seen.length >= skits.length) this.seen.splice(0, this.seen.length - 1);
    this.troupe.cast(next);
  }

  private roleOf(skit: SkitDef, who: string): Role {
    const role = roleAt(skit, who, this.now, this.troupe.lengthOf);
    if (this.fright?.who !== who) return role;
    return frightened(role, this.fright.age, this.fright.falls, this.troupe.lengthOf) ?? role;
  }

  private draw(passed: number): void {
    const { skit, fright } = this;
    if (fright && !this.isAfraid(fright)) this.fright = null;
    if (skit) {
      this.troupe.draw(skit, this.now, passed, (who) => this.roleOf(skit, who));
      this.tremble(skit);
    }
    this.renderer.render(this.scene, this.camera);
  }

  private isAfraid({ age, falls }: Fright): boolean {
    return frightened(NOBODY, age, falls, this.troupe.lengthOf) !== null;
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
    const hit = [...this.troupe.players].find(([who, { figure, middle }]) => {
      const role = roleAt(skit, who, this.now, this.troupe.lengthOf);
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
    this.troupe.clear();
    this.taps.clear();
    this.fright = null;
  }

  close(): void {
    this.troupe.close();
    this.light.close();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

const NOBODY: Role = {
  ...{ seen: true, x: 0, near: 0, high: 0, size: 1, heading: 0, roll: 0, spin: 0 },
  ...{ pose: null, says: null },
};
