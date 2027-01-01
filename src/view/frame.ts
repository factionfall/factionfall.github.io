// The picture of one moment of a beat: who is where and does what, and what is on its way.
import type { Drift } from "../core/battle/raft.ts";
import { type BattleState, isStanding, type Side, type Squad, type SquadId } from "../core/battle/state.ts";
import type { Hex } from "../core/hex.ts";
import type { ClipName } from "../story/figure.ts";
import type { Label } from "./after.ts";
import type { Beat } from "./beats.ts";
import { showGround } from "./frameGround.ts";
import { showSquad } from "./frameSquads.ts";
import { showThing } from "./frameThings.ts";
import type { Spot } from "./hexLayout.ts";
import { stageOf } from "./stage.ts";

/** What a figure does. `time`: from 0 to 1, for "move" one for each hex. */
export type Act = {
  readonly clip: ClipName;
  readonly time: number;
  /** Looks there instead of at the nearest enemy. */
  readonly towards: Spot | null;
};

/** `foot`: the mark of their side, if it is not where they are. Null: it has gone. */
export type Placed = { readonly at: Spot; readonly alpha: number; readonly foot?: Spot | null };

/** One moment of a beat. */
export type Frame = {
  /** The beat it belongs to, and from 0 to 1 how much of it is over. */
  readonly beat: Beat;
  readonly time: number;
  readonly battle: BattleState;
  /** Squads that are not at rest: where they are now, and how visible. */
  readonly squads: ReadonlyMap<SquadId, Placed>;
  /** Whoever is not in here just stands there. */
  readonly acts: ReadonlyMap<SquadId, Act>;
  /** Something on its way to a target. */
  readonly shot: Spot | null;
  readonly area: readonly Hex[];
  /** An obstacle on its way. `part`: from 0 to 1, how much of it is over. */
  readonly rolling: {
    readonly obstacle: string;
    readonly from: Hex;
    readonly goal: Hex;
    readonly at: Spot;
    readonly towards: Spot;
    readonly steps: number;
    readonly part: number;
  } | null;
  /** An obstacle that falls over. `part`: from 0 to 1, how far it is down. Afterwards it lies there until the beat ends. */
  readonly falling: {
    readonly obstacle: string;
    readonly foot: Hex;
    readonly towards: Spot;
    readonly part: number;
  } | null;
  /** Rafts on their way. `landed`: the ground of the battle already is the one after it. */
  readonly afloat: { readonly moves: Drift["moves"]; readonly landed: boolean } | null;
  /** Middles of blasts, and from 0 to 1 how far they are. */
  readonly bursts: readonly { readonly at: Spot; readonly part: number }[];
  readonly labels: readonly Label[];
  /** From 0 to 1 while the labels rise. */
  readonly rise: number;
  /** Who is just giving up, and from 0 to 1 how far the white flag is up. */
  readonly flag: { readonly side: Side; readonly part: number } | null;
};

/** The picture at `time`, from 0 to 1. */
export function frameOf(beat: Beat, time: number): Frame {
  const stage = stageOf(beat, time);
  // In the order of the events: whoever is routed has to be where they fell
  for (const event of beat.events) {
    showSquad(stage, event);
    showGround(stage, event);
    showThing(stage, event);
  }
  const { landed, since, squads, acts, shot, area, rolling, falling, afloat, bursts, flag } = stage;
  return {
    ...{ beat, time, squads, acts, shot, area, rolling, falling, afloat, bursts, flag },
    battle: landed ? beat.after : beat.before,
    labels: landed ? beat.labels : [],
    rise: since,
  };
}

/** How far a squad has its white flag up. Only who gave up still stands on the side that has lost. */
export function flagOf(battle: BattleState, frame: Pick<Frame, "flag"> | null, squad: Squad): number {
  if (!isStanding(squad)) return 0;
  if (frame?.flag?.side === squad.side) return frame.flag.part;
  return battle.winner && battle.winner !== squad.side ? 1 : 0;
}
