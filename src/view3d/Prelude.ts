// A scene on the battlefield before the battle: somebody is there who has nothing to do with it, and then the armies come.
// Only for the eye: the battle has not begun, and nothing of it changes.
import { Vector3 } from "three";
import { type BattleState, isStanding, type Squad, type SquadId } from "../core/battle/state.ts";
import { type Hex, hexKey } from "../core/hex.ts";
import type { PreludeDef } from "../story/skit.ts";
import type { BattlePicture } from "../view/BattleScene.ts";
import type { Act, Frame } from "../view/frame.ts";
import { HEX_SIZE, type Spot, spotOf } from "../view/hexLayout.ts";
import { fitted, roleAt, shakeAt } from "./skit.ts";
import { RADIUS, STEP, spaceAt } from "./space.ts";
import { Troupe, type TroupeOptions } from "./Troupe.ts";

/** A free row of the board. */
export type Lane = { readonly middle: Vector3; readonly edge: number };

/** Milliseconds that the armies need, and how long the eye takes to come nearer. */
export const MARCH = 1900;
const NEARER = 1100;
/** A scene is played within so many units to each side; a shorter row has no room for it. */
const ROOM = 9;
/** From how far the eye looks on: nearer than the whole field, further than for a blow. */
export const LOOKS_ON = 34;
const HEX_WIDTH = Math.sqrt(3) * HEX_SIZE;

/** Where a scene can be played: level ground from edge to edge, near the middle, and with as few squads as possible. */
export function laneOf(battle: BattleState, chasms: ReadonlySet<string>): Lane | null {
  const fields = Object.values(battle.board);
  const rows = [...new Set(fields.map(({ hex }) => hex.r))].sort((a, b) => a - b);
  const centre = ((rows[0] ?? 0) + (rows.at(-1) ?? 0)) / 2;
  const lanes = rows.flatMap((row) => {
    const mine = fields.filter(({ hex }) => hex.r === row);
    const [{ height } = { height: 0 }] = mine;
    if (mine.some((field) => field.height !== height || !isFree(battle, field.hex, chasms))) return [];
    const places = mine.map(({ hex }) => spaceAt(hex, height));
    const [left, right] = [Math.min(...places.map(({ x }) => x)), Math.max(...places.map(({ x }) => x))];
    const edge = (right - left) / 2 + RADIUS;
    const middle = new Vector3((left + right) / 2, height * STEP, places[0]?.z ?? 0);
    const squads = battle.squads.filter(({ hex }) => hex.r === row).length;
    return edge < ROOM ? [] : [{ lane: { middle, edge }, cost: Math.abs(row - centre) + 1.5 * squads }];
  });
  return lanes.sort((a, b) => a.cost - b.cost)[0]?.lane ?? null;
}

function isFree(battle: BattleState, hex: Hex, chasms: ReadonlySet<string>): boolean {
  const field = battle.board[hexKey(hex)];
  return field !== undefined && !chasms.has(field.terrain) && battle.obstacles[hexKey(hex)] === undefined;
}

/** From where a squad comes: out of its row, or as far out as nothing is in its way. */
function startOf(battle: BattleState, { hex }: Squad, chasms: ReadonlySet<string>): Hex {
  const row = Object.values(battle.board).filter((field) => field.hex.r === hex.r);
  const centre = row.reduce((sum, field) => sum + field.hex.q, 0) / Math.max(1, row.length);
  const out = hex.q < centre ? -1 : 1;
  const next = ({ q, r }: Hex): Hex => ({ q: q + out, r });
  let at = hex;
  while (isFree(battle, next(at), chasms)) at = next(at);
  // From outside, unless something is in the way
  return battle.board[hexKey(next(at))] ? at : next(at);
}

/** All squads on their way in. `part`: from 0 to 1. */
export function marchAt(battle: BattleState, chasms: ReadonlySet<string>, part: number): Frame {
  const squads = new Map<SquadId, { at: Spot; alpha: number }>();
  const acts = new Map<SquadId, Act>();
  for (const squad of battle.squads.filter(isStanding)) {
    const goal = spotOf(squad.hex, battle.board[hexKey(squad.hex)]?.height ?? 0);
    const from = spotOf(startOf(battle, squad, chasms));
    const x = from.x + (goal.x - from.x) * part;
    squads.set(squad.id, { at: { ...goal, x }, alpha: Math.min(1, part * 4) });
    if (part < 1 && from.x !== goal.x)
      acts.set(squad.id, { clip: "move", time: Math.abs(x - from.x) / HEX_WIDTH, towards: null });
  }
  return {
    ...{ battle, time: part, squads, acts },
    beat: {
      ...{ events: [], before: battle, after: battle, duration: MARCH, hold: 0 },
      ...{ decides: false, labels: [] },
    },
    ...{
      shot: null,
      area: [],
      rolling: null,
      falling: null,
      afloat: null,
      bursts: [],
      labels: [],
      rise: 0,
      flag: null,
    },
  };
}

export class Prelude {
  readonly troupe: Troupe;
  readonly lane: Lane;
  private readonly skit: PreludeDef;
  private readonly chasms: ReadonlySet<string>;
  private now = 0;

  constructor(
    skit: PreludeDef,
    lane: Lane,
    options: Omit<TroupeOptions, "edge"> & { readonly chasms: ReadonlySet<string> },
  ) {
    this.lane = lane;
    this.chasms = options.chasms;
    this.skit = fitted(skit, ROOM, lane.edge);
    this.troupe = new Troupe({ ...options, edge: lane.edge });
    this.troupe.group.position.copy(lane.middle);
    this.troupe.cast(this.skit);
  }

  /** Returns whether it is over. `front`: towards whoever watches, in radians. */
  step(passed: number, front: number): boolean {
    this.now += passed;
    const { skit, now, troupe } = this;
    troupe.draw(skit, now, passed, (who) => roleAt(skit, who, now, troupe.lengthOf, front));
    return now >= Math.max(skit.lasts, skit.arrives + MARCH);
  }

  /** The battle as it is seen meanwhile: without anybody until the armies come. */
  over(picture: BattlePicture): BattlePicture {
    const { battle } = picture;
    const part = (this.now - this.skit.arrives) / MARCH;
    if (part > 0)
      return { ...picture, preview: null, motion: marchAt(battle, this.chasms, Math.min(1, part)) };
    const empty = { ...battle, squads: [] };
    return { ...picture, battle: empty, preview: null, motion: marchAt(empty, this.chasms, 0) };
  }

  /** From 0 to 1, how near the eye is: back for the armies. */
  nearness(): number {
    const { now, skit } = this;
    const part = Math.max(0, Math.min(1, now / NEARER, (skit.arrives + NEARER - now) / NEARER));
    return part * part * (3 - 2 * part);
  }

  shake(): number {
    return 0.1 * shakeAt(this.skit, this.now) * Math.sin(this.now / 14);
  }

  close(): void {
    this.troupe.group.removeFromParent();
    this.troupe.particles.points.removeFromParent();
    this.troupe.close();
  }
}
