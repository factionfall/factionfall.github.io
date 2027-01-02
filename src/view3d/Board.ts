// The battlefield in three dimensions. Like the drawn one (view/BattleScene.ts) it shows what it is given and reports
// hexes; what a tap means is decided outside.
import {
  ACESFilmicToneMapping,
  Box3,
  ConeGeometry,
  type Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Scene,
  Sphere,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Ray } from "../core/battle/light.ts";
import { sightNow } from "../core/battle/mist.ts";
import type { BattleState } from "../core/battle/state.ts";
import { gustAt } from "../core/battle/wind.ts";
import { type Hex, type HexKey, hexKey, neighbours, sameHex } from "../core/hex.ts";
import type { Field, FieldMap } from "../core/map.ts";
import type { ModelsLook, MoodDef } from "../story/model.ts";
import type { PreludeDef } from "../story/skit.ts";
import { labelText } from "../view/after.ts";
import type { BattlePicture, BattleSceneOptions } from "../view/BattleScene.ts";
import { IMPACT } from "../view/beats.ts";
import type { Frame } from "../view/frame.ts";
import { hexOn, type Point } from "../view/hexLayout.ts";
import { beamsOf } from "./beams.ts";
import { Effects } from "./effects.ts";
import { Eye } from "./eye.ts";
import { AFLOAT, floorOf, type Kinds } from "./floor.ts";
import { Glow } from "./glow.ts";
import type { Look } from "./ground.ts";
import type { Kit } from "./kit.ts";
import { Labels } from "./labels.ts";
import { Light, plainMood } from "./light.ts";
import { WATER } from "./liquid.ts";
import { Marks, markPicture } from "./marks.ts";
import { laneOf, Prelude } from "./Prelude.ts";
import { type Detail, pace, pauseOf, qualityOf } from "./quality.ts";
import { shiftsOf } from "./rafts.ts";
import { dropIslets, isletsOf } from "./sky.ts";
import { FIGURE, rim, STEP, spaceAt, groundOf as underneath } from "./space.ts";
import { Squads } from "./squads.ts";
import { forceIn } from "./tags.ts";
import { Things } from "./things.ts";

export type BoardOptions = Omit<BattleSceneOptions, "pixelRatio"> &
  Kinds & {
    readonly kit: Kit;
    readonly models: ModelsLook;
    readonly raysOf: (battle: BattleState) => readonly Ray[];
  };

/** Milliseconds: after a rest everything goes on from where it was, instead of leaping ahead. */
const LONGEST = 100;
const REST = new Vector3();

export class Board {
  readonly eye: Eye;
  readonly fields = (): FieldMap => this.map;
  private readonly options: BoardOptions;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly labels = new Labels();
  private readonly marks: Marks;
  private readonly squads: Squads;
  private readonly things: Things;
  private readonly effects: Effects;
  private readonly arrow: Mesh;
  private readonly light: Light;
  private readonly mood: MoodDef;
  private glow: Glow | null = null;
  private detail: Detail = "auto";
  private ground: Group | null = null;
  /** Other islands around this one. */
  private readonly islets: Group;
  private beams: readonly InstancedMesh[] = [];
  /** What stood on the field when they were drawn. */
  private lit: BattleState["obstacles"] | null = null;
  private map: FieldMap;
  private picture: BattlePicture;
  private hovered: Hex | null = null;
  private clock = 0;
  /** Whoever gets sick from it wants no view that moves by itself. */
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private nearer = false;
  private shook = false;
  /** Whoever acts now has to be in sight. Only with the next picture: by then the page knows what lies over the field. */
  private seeks = true;
  private waited = 0;
  private idle = 0;
  /** Shadows of those who only breathe are drawn for every second picture. */
  private shaded = false;
  private prelude: { readonly scene: Prelude; readonly onEnd: () => void } | null = null;

  constructor(parent: HTMLElement, options: BoardOptions) {
    this.options = options;
    this.picture = options.picture;
    this.map = fieldsOf(options.picture.battle);
    const { theme, kit, models } = options;
    const { highlight } = theme.colours;
    this.mood = models.moods?.[options.place ?? ""] ?? plainMood(theme);
    this.renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.autoUpdate = false;
    parent.append(this.renderer.domElement, this.labels.element);
    // After the listener of three.js
    this.renderer.domElement.addEventListener("webglcontextrestored", () => {
      this.light.restore();
      this.wake();
    });

    this.eye = new Eye(options.insets ?? { top: 0, bottom: 0 });
    this.marks = new Marks(this.heightOf);
    this.things = new Things(kit, models, this.heightOf, options.rails);
    this.squads = new Squads({
      ...{ kit, look: models, theme, units: options.units, might: options.might, labels: this.labels },
      ...{
        heightOf: this.heightOf,
        screenOf: (place) => this.eye.screenOf(place),
        angle: () => this.eye.angle,
      },
    });
    const field = new Box3().setFromPoints(this.corners()).getBoundingSphere(new Sphere());
    this.effects = new Effects({
      ...{ look: models.effects ?? null, heightOf: this.heightOf, flows: options.flows },
      steams: options.steams,
      flying: new Set(Object.keys(models.flying ?? {})),
      hasForce: (squad) => forceIn(squad, options.units.get(squad.unit)) > 0,
      ...{ air: this.mood.air ?? [], middle: field.center.setY(0), radius: field.radius },
    });
    this.arrow = new Mesh(
      new ConeGeometry(0.3, 0.55, 4).rotateX(Math.PI),
      new MeshBasicMaterial({ color: highlight, toneMapped: false, fog: false }),
    );
    this.scene.add(this.marks.group, this.squads.group, this.things.group, this.effects.group, this.arrow);
    this.light = new Light(this.renderer, this.scene, this.corners(), this.mood);
    this.islets = isletsOf(this.map, this.look(), field.center, field.radius, this.light.hazeColour);
    this.scene.add(this.islets);
    this.setDetail(this.detail);
    this.lay();
    this.resize(parent.clientWidth, parent.clientHeight);
    this.drawMarks();
  }

  /** The ground in the light of this place. */
  private look(): Look {
    const { theme } = this.options;
    const { background, rock } = this.mood;
    return { ...theme, colours: { ...theme.colours, background }, rock };
  }

  private lay(): void {
    if (this.ground) {
      this.scene.remove(this.ground);
      // Water, thorns and craters change it many times in a battle
      this.ground.traverse((one) => {
        if (one instanceof Mesh) one.geometry.dispose();
        if (one instanceof InstancedMesh) one.dispose();
      });
    }
    this.ground = floorOf(this.map, this.look(), this.options, gustOf(this.picture.battle));
    this.scene.add(this.ground);
  }

  private shine(battle: BattleState): void {
    if (battle.obstacles === this.lit) return;
    this.lit = battle.obstacles;
    for (const beam of this.beams) {
      this.scene.remove(beam);
      beam.geometry.dispose();
      beam.dispose();
    }
    this.beams = beamsOf(this.options.raysOf(battle), this.heightOf);
    if (this.beams.length > 0) this.scene.add(...this.beams);
  }

  /** Corners of the hexes at the edge and of high ones, and where heads of figures there are: the rest lies between. */
  private corners(): Vector3[] {
    const outside = ({ hex, height }: Field) =>
      height > 0 || neighbours(hex).some((next) => !this.map.has(hexKey(next)));
    return [...this.map.values()].filter(outside).flatMap(({ hex, height }) => {
      const middle = spaceAt(hex, height);
      const around = rim().map(([x, z]) => new Vector3(middle.x + x, middle.y, middle.z + z));
      return [...around, new Vector3(middle.x, middle.y + 2.6 * FIGURE, middle.z)];
    });
  }

  resize(width: number, height: number): void {
    if (width < 1 || height < 1) return;
    this.wake();
    this.renderer.setSize(width, height);
    this.eye.resize({ width, height });
    this.seeks = true;
    this.showAll();
  }

  showAll(): void {
    this.eye.fit(this.corners());
  }

  setDetail(detail: Detail): void {
    this.detail = detail;
    const quality = qualityOf(detail, pace.step());
    this.light.set(quality);
    this.islets.visible = quality.extras;
    this.effects.share = quality.particles;
    if (!quality.glow) this.glow?.close();
    this.glow = quality.glow ? (this.glow ?? new Glow(this.renderer)) : null;
  }

  /** Somebody is there. */
  wake(): void {
    this.idle = 0;
  }

  present(picture: BattlePicture): void {
    this.wake();
    const before = this.picture;
    this.picture = picture;
    if (picture.battle.board !== before.battle.board || gustOf(picture.battle) !== gustOf(before.battle)) {
      this.map = fieldsOf(picture.battle);
      this.lay();
    }
    this.drawMarks();
    if (picture.battle.active !== before.battle.active) this.seeks = true;
  }

  /** Plays a scene before anything is told of the battle. False: there is no room for it here. */
  play(skit: PreludeDef, onEnd: () => void): boolean {
    const { kit, models, theme, chasms } = this.options;
    const lane = laneOf(this.picture.battle, chasms);
    if (!lane || this.calm) return false;
    const screenOf = (place: Vector3) => this.eye.screenOf(place);
    const scene = new Prelude(skit, lane, { kit, models, theme, chasms, screenOf });
    this.scene.add(scene.troupe.group, scene.troupe.particles.points);
    this.labels.element.after(scene.troupe.signs);
    this.marks.group.visible = false;
    this.prelude = { scene, onEnd };
    return true;
  }

  /** The end of the scene, also before its time. */
  endPrelude(): void {
    const { prelude } = this;
    if (!prelude) return;
    this.prelude = null;
    prelude.scene.close();
    this.marks.group.visible = true;
    prelude.onEnd();
  }

  /** Called for every picture of the screen. */
  update(passed: number): void {
    this.options.onTick(passed);
    this.idle += passed;
    this.waited += passed;
    if (this.prelude?.scene.step(passed, this.eye.angle)) this.endPrelude();
    const scene = this.prelude?.scene;
    const picture = scene?.over(this.picture) ?? this.picture;
    const still = this.options.still();
    if (this.seeks && !this.prelude) this.seek();
    const moved = this.eye.update(passed, still);
    const { battle, motion } = picture;
    const moves = moved || motion !== null;
    if (moves) this.wake();
    if (this.waited < pauseOf(moves, this.idle)) return;
    const waited = Math.min(this.waited, LONGEST);
    this.clock += waited;
    // While nothing moves fewer pictures are drawn, and that says nothing about the device
    if (this.detail === "auto" && moves && pace.frame(this.waited)) this.setDetail("auto");
    // A scene is seen as the board always is: going nearer hid where it takes place
    if (this.comeNear(motion)) this.eye.place();
    this.labels.fitTo(this.eye.heightOf(2.2));
    this.squads.draw(picture, waited, still);
    WATER.value = still ? 0 : this.clock / 1000;
    this.waited = 0;
    const shifts = shiftsOf(motion, this.heightOf);
    this.things.show(battle, motion, shifts);
    this.shine(battle);
    for (const piece of this.ground?.getObjectByName(AFLOAT)?.children ?? [])
      piece.position.copy(shifts.get(piece.name as HexKey) ?? REST);
    const blow = this.effects.show({
      ...{ battle, frame: motion, clock: still ? 0 : this.clock },
      flies: !this.squads.reachesOut(picture),
      halos: this.squads.halos(),
    });
    const shake = blow + (scene?.shake() ?? 0);
    if (shake !== 0 && !this.calm) this.eye.place(shake);
    else if (this.shook) this.eye.place();
    this.shook = shake !== 0;
    this.labels.float(
      (motion?.labels ?? []).map((label) => {
        const place = this.middleOf(label.hex);
        const text = labelText(label, this.options.lootText);
        return {
          text,
          at: this.eye.screenOf(place.setY(place.y + 2.9 * FIGURE + 1.1 * (motion?.rise ?? 0))),
        };
      }),
    );
    this.pointAt(motion ? null : this.active(), still);
    this.light.setMist(Number.isFinite(sightNow(battle)));
    this.light.follow(this.eye.camera);
    this.shaded = moves || !this.shaded;
    this.renderer.shadowMap.needsUpdate = this.shaded;
    this.renderer.render(this.scene, this.eye.camera);
    this.glow?.render();
  }

  private seek(): void {
    this.seeks = false;
    const active = this.active();
    if (active) this.eye.lookAt(this.middleOf(active), 0.42, this.options.clear?.());
  }

  /** The blow that decides the battle is seen from nearby. Returns whether that moves the view. */
  private comeNear(frame: Frame | null): boolean {
    const { beat, time = 0 } = frame ?? {};
    const lead = beat?.decides && !this.calm ? beat.events.find(({ type }) => type === "squadHit") : null;
    const target = lead?.type === "squadHit" && beat?.before.squads.find(({ id }) => id === lead.target);
    const before = this.nearer;
    this.nearer = Boolean(target);
    if (target) this.eye.approach(this.middleOf(target.hex), closeness(time));
    else this.eye.approach(null, 0);
    return this.nearer || before;
  }

  private pointAt(hex: Hex | null, still: boolean): void {
    this.arrow.visible = hex !== null;
    if (!hex) return;
    this.arrow.position.copy(this.middleOf(hex));
    // Over the numbers, which take more of the field the smaller its picture is
    const numbers = this.labels.high / Math.max(1, this.eye.heightOf(1));
    const sway = still ? 0 : 0.18 * Math.sin(this.clock / 240);
    this.arrow.position.y += this.squads.topOf(this.picture) + numbers + 0.45 + sway;
    this.arrow.rotation.y = still ? 0 : this.clock / 700;
  }

  active(): Hex | null {
    const { battle } = this.picture;
    return (!battle.winner && battle.squads.find(({ id }) => id === battle.active)?.hex) || null;
  }

  /** Where the keys start from. */
  cursor(): Hex | null {
    return this.picture.chosen ?? this.active();
  }

  readonly heightOf = (hex: Hex): number => this.map.get(hexKey(hex))?.height ?? 0;
  middleOf(hex: Hex): Vector3 {
    return spaceAt(hex, this.heightOf(hex));
  }

  /** The field under a point of the screen: a figure in front of it counts more than the ground behind. */
  fieldAt(point: Point): Field | null {
    const standing = this.picture.battle.squads
      .filter(({ health }) => health > 0)
      .filter(({ hex }) => this.isOnFigure(hex, point))
      // The one further to the front covers the others
      .sort((a, b) => this.depthOf(a.hex) - this.depthOf(b.hex));
    const [front] = standing;
    if (front) return this.map.get(hexKey(front.hex)) ?? null;
    for (let height = 3; height >= 0; height--) {
      const place = this.eye.groundAt(point, height * STEP);
      const field = place && this.map.get(hexKey(hexOn(underneath(place))));
      if (field?.height === height) return field;
    }
    return null;
  }

  private depthOf(hex: Hex): number {
    return this.middleOf(hex).distanceTo(this.eye.camera.position);
  }

  isOnFigure(hex: Hex, { x, y }: Point): boolean {
    const place = this.middleOf(hex);
    const foot = this.eye.screenOf(place);
    const top = this.eye.screenOf(place.setY(place.y + 2.2 * FIGURE));
    const high = foot.y - top.y;
    return Math.abs(x - foot.x) < 0.3 * high && y < foot.y + 0.1 * high && y > top.y;
  }

  hover(field: Field | null): void {
    const hex = field?.hex ?? null;
    if (this.prelude || hex === this.hovered || (hex && this.hovered && sameHex(hex, this.hovered))) return;
    this.hovered = hex;
    this.drawMarks();
    this.options.onPoint(hex);
  }

  private drawMarks(): void {
    const active = this.picture.motion ? null : this.active();
    const { theme, steams } = this.options;
    markPicture(this.marks, this.picture, theme, { active, hovered: this.hovered, steams });
  }

  close(): void {
    this.prelude?.scene.close();
    this.squads.close();
    this.effects.close();
    dropIslets(this.islets);
    this.light.close();
    this.glow?.close();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.labels.element.remove();
  }
}

/** There when the blow lands, back at the end of the beat. */
export function closeness(time: number): number {
  const part = Math.min(1, time / IMPACT, (1 - time) / 0.3);
  return part * part * (3 - 2 * part);
}

/** Only in the round at the end of which it blows. */
const gustOf = (battle: BattleState) => (battle.winner ? null : gustAt(battle, battle.round));

function fieldsOf(battle: BattleState): FieldMap {
  return new Map(Object.entries(battle.board) as [HexKey, Field][]);
}
