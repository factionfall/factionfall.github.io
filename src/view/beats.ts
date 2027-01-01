// Turns the events of a battle into beats: short scenes one after another, each with a picture for every moment.
// Works out no rules: events carry the results, and the next state of the game has the last word (see director.ts).
import { hexesAround } from "../core/battle/explode.ts";
import type { Drift } from "../core/battle/raft.ts";
import {
  type BattleState,
  findSquad,
  isStanding,
  type Side,
  type Squad,
  type SquadId,
} from "../core/battle/state.ts";
import type { BattleEvent } from "../core/commands.ts";
import { distance, type Hex, hexKey, sameHex } from "../core/hex.ts";
import type { ClipName } from "../story/figure.ts";
import { afterEvent, goalHexes, type Label, labelsOf, spread } from "./after.ts";
import { type Spot, spotOf } from "./hexLayout.ts";

export type Beat = {
  readonly events: readonly BattleEvent[];
  readonly before: BattleState;
  readonly after: BattleState;
  /** Milliseconds at normal speed. 0: nothing to see, only something to tell. */
  readonly duration: number;
  /** Milliseconds more that everything stands still when the blow lands: that gives it weight. */
  readonly hold: number;
  /** With it one side has nobody left. */
  readonly decides: boolean;
  readonly labels: readonly Label[];
};

/** What a figure does. `time`: from 0 to 1, for "move" one for each hex. */
export type Act = {
  readonly clip: ClipName;
  readonly time: number;
  /** Looks there instead of at the nearest enemy. */
  readonly towards: Spot | null;
};

/** `foot`: the mark of their side, if it is not where they are. Null: it has gone. */
type Placed = { readonly at: Spot; readonly alpha: number; readonly foot?: Spot | null };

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

/** When a blow lands: only then health and terrain change. */
export const IMPACT = 0.35;
const FADE_FROM = 0.8;
const DEED = 600;
/** Everything stands still for a moment: at any blow, at one that takes a third of the health and more, at the last one. */
const HOLD = { light: 40, heavy: 110, last: 420 };
/** Fire and smoke need their time. */
const BLAST = 1000;
/** So many stones are seen to burst: each costs the device a cloud of its own. */
const STONES = 4;
/** One column brings down the next: quick, or it would not look like one movement. */
const TOPPLE = 760;
/** How high somebody flies who is thrown back, in levels of the ground. */
const ARC = 4;
const PER_STEP = 220;
const PER_ROLL = 170;
/** Of the time an obstacle takes to roll into a chasm. */
export const FALLS_FROM = 0.5;
/** Time to fall over. */
const ROUTED = 600;
/** Longer than any blow: a battle ends with it, and nobody should miss why. */
const SURRENDER = 1600;
const FLAG_UP = 0.3;

export function beatsOf(start: BattleState, events: readonly BattleEvent[]): Beat[] {
  const beats: Beat[] = [];
  let before = start;
  for (let index = 0; index < events.length; ) {
    const lead = events[index] as BattleEvent;
    let end = index + 1;
    // Whoever is routed leaves in the same beat, and a blast hits everyone at once
    while (belongsTo(lead, events[end])) end++;
    const own = events.slice(index, end);
    const after = own.reduce(afterEvent, before);
    const routs = own.some(({ type }) => type === "squadRouted");
    const duration = durationOf(lead) + (routs ? ROUTED : 0);
    const decides = [before, after].map(sidesLeft).join() === "2,1";
    const hold = duration > 0 ? holdOf(before, own, decides) : 0;
    beats.push({ events: own, before, after, duration, hold, decides, labels: labelsOf(after, own) });
    before = after;
    index = end;
  }
  return beats;
}

const sidesLeft = ({ squads }: BattleState) =>
  new Set(squads.filter(isStanding).map(({ side }) => side)).size;

function holdOf(before: BattleState, events: readonly BattleEvent[], decides: boolean): number {
  const blows = events.flatMap((event) => (event.type === "squadHit" && event.damage > 0 ? [event] : []));
  const [lead] = events;
  if (blows.length > 0 && decides) return HOLD.last;
  if (isBlast(lead) || lead?.type === "orderGiven") return HOLD.heavy;
  const heavy = blows.some(
    ({ target, damage }) => damage * 3 >= (findSquad(before, target)?.health ?? Number.POSITIVE_INFINITY),
  );
  return heavy ? HOLD.heavy : blows.length > 0 ? HOLD.light : 0;
}

/** How long all of it takes, at normal speed. */
export const lengthOf = ({ duration, hold }: Beat): number => duration + hold;

/** From milliseconds since the beginning to the time of the beat, from 0 to 1. */
export function timeAt({ duration, hold }: Beat, passed: number): number {
  const landing = duration * IMPACT;
  const moving = passed <= landing ? passed : Math.max(landing, passed - hold);
  return duration > 0 ? moving / duration : 1;
}

/** The other way round: milliseconds until this time. What happens with the blow happens before the standstill. */
export const passedAt = ({ duration, hold }: Beat, time: number): number =>
  time * duration + (time > IMPACT ? hold : 0);

const isBreath = (lead: BattleEvent | undefined): boolean =>
  lead?.type === "sleeperStirred" && lead.hexes.length > 0;

/** Hits everybody in its area in the same moment. */
export const isBlast = (lead: BattleEvent | undefined): boolean =>
  lead?.type === "areaStruck" ||
  lead?.type === "obstacleBurst" ||
  lead?.type === "obstacleToppled" ||
  lead?.type === "obstacleRammed" ||
  lead?.type === "omenFell" ||
  isBreath(lead) ||
  lead?.type === "squadHurled" ||
  lead?.type === "glovePunched" ||
  lead?.type === "boomerangThrown" ||
  lead?.type === "engineFired";

/** What ground can do for whoever rests on it. */
const GIFTS: ReadonlySet<BattleEvent["type"]> = new Set([
  "squadHealed",
  "squadShielded",
  "squadRoused",
  "weaponImbued",
  "squadWarded",
]);

/** An order touches everybody at once. */
const OF_ORDERS: ReadonlySet<BattleEvent["type"]> = new Set([
  "squadHit",
  "squadShielded",
  "squadHealed",
  "squadPoisoned",
  "squadDefended",
  "fireSpread",
  "steamRose",
  "groundBurnt",
  "obstacleBroken",
]);

/** Whoever drains gets it back with the same blow. */
export const isBite = (lead: BattleEvent | undefined, next: BattleEvent | undefined): boolean =>
  lead?.type === "squadHit" && next?.type === "squadHealed" && next.target === lead.squad;

function belongsTo(lead: BattleEvent, next: BattleEvent | undefined): boolean {
  if (next?.type === "squadRouted" || isBite(lead, next)) return true;
  if (lead.type === "bedUsed") return next?.type === "squadHealed" || next?.type === "squadStunned";
  if (lead.type === "cakeThrown") return next?.type === "squadStunned";
  if (lead.type === "tubSpilled") return next?.type === "groundBurnt" || next?.type === "firesOut";
  if (next?.type === "hitSpared") return lead.type === "squadHit";
  // A spring that has healed somebody dries up, and a rune goes out
  if (GIFTS.has(lead.type)) return next?.type === "terrainChanged";
  if (lead.type === "waveCame") return next?.type === "squadHealed";
  if (lead.type === "orderGiven" || lead.type === "boonTaken")
    return next !== undefined && OF_ORDERS.has(next.type);
  if (
    lead.type === "leverPulled" ||
    lead.type === "plantSnapped" ||
    lead.type === "stonesFell" ||
    lead.type === "lightShone" ||
    lead.type === "mirrorTurned" ||
    lead.type === "snowSlid" ||
    lead.type === "groundTurned" ||
    lead.type === "groundGrew"
  )
    return next?.type === "squadHarmed";
  if (lead.type === "obstacleStruck") return next?.type === "obstacleBroken";
  if (lead.type === "bridgeFell") return next?.type === "squadFell" || next?.type === "obstacleBroken";
  if (lead.type === "groundBroke")
    return (
      next !== undefined &&
      ["squadHarmed", "fireSpread", "steamRose", "groundBurnt", "obstacleBroken"].includes(next.type)
    );
  if (!isBlast(lead)) return false;
  return (
    next?.type === "squadHit" ||
    // Of a fuse that has burnt down
    next?.type === "squadHarmed" ||
    next?.type === "squadPoisoned" ||
    next?.type === "obstacleBurst" ||
    next?.type === "obstacleBroken" ||
    next?.type === "groundBurnt" ||
    next?.type === "fireSpread" ||
    next?.type === "steamRose" ||
    next?.type === "firesOut" ||
    (next?.type === "groundGave" && next.squad === null)
  );
}

function durationOf(event: BattleEvent): number {
  switch (event.type) {
    case "squadMoved":
    case "squadSlipped":
      return PER_STEP * Math.max(1, event.path.length - 1);
    case "squadShoved":
    case "squadScared":
    case "squadCarried":
      return Math.max(DEED, PER_STEP * (event.path.length - 1));
    case "boomerangThrown":
      return Math.max(BLAST, PER_ROLL * (event.hexes.length + 1));
    case "obstacleRolled":
      return PER_ROLL * (event.path.length - 1) + (event.lost ? DEED : 0);
    case "obstacleToppled":
    case "ringSpun":
      return TOPPLE;
    case "sleeperStirred":
      return isBreath(event) ? BLAST : DEED;
    case "squadHurled":
      return Math.max(BLAST, PER_STEP * distance(event.from, event.to));
    case "squadBounced":
    case "squadTossed":
      return Math.max(DEED, PER_STEP * distance(event.from, event.to));
    case "areaStruck":
    case "obstacleBurst":
    case "engineFired":
    case "glovePunched":
    case "cakeThrown":
    case "tubSpilled":
    case "bedUsed":
    case "boomSounded":
    case "groundBroke":
    case "bridgeFell":
    case "stonesFell":
    case "lightShone":
    case "mirrorTurned":
    case "raftsDrifted":
    case "spoutsBlew":
    case "snowSlid":
    case "omenFell":
    case "orderGiven":
    case "waveCame":
    case "reservesCame":
    case "boonTaken":
      return BLAST;
    case "sideRetreated":
      return SURRENDER;
    case "roundStarted":
    case "barriersFell":
    case "fireSpread":
    case "steamRose":
    case "groundBurnt":
    case "firesOut":
    case "darknessLifted":
    case "moraleFull":
    case "turnStarted":
    case "taskDone":
    case "battleEnded":
    case "squadRouted":
    case "squadWaited":
    case "squadDefended":
    case "squadSurfaced":
      return 0;
    default:
      return DEED;
  }
}

/** The picture at `time`, from 0 to 1. */
export function frameOf(beat: Beat, time: number): Frame {
  const { before, after, events, labels } = beat;
  const landed = time >= IMPACT;
  const squads = new Map<SquadId, Placed>();
  const placeOf = (hex: Hex) => spotOf(hex, before.board[hexKey(hex)]?.height ?? 0);
  const depthAt = (battle: BattleState, id: SquadId) => depthOf(findSquad(battle, id));
  const centreOf = (id: SquadId) => lowered(placeOf(hexOf(before, id)), depthAt(before, id));
  /** From as deep as somebody is to as deep as they will be. */
  const wayOf = (id: SquadId, path: readonly Hex[]) =>
    path.map((hex, index) =>
      lowered(
        placeOf(hex),
        index === 0 ? depthAt(before, id) : index === path.length - 1 ? depthAt(after, id) : 0,
      ),
    );
  const acts = new Map<SquadId, Act>();
  let shot: Spot | null = null;
  const area: Hex[] = [];
  let flag: Frame["flag"] = null;
  let rolling: Frame["rolling"] = null;
  let falling: Frame["falling"] = null;
  let afloat: Frame["afloat"] = null;
  const bursts: { at: Spot; part: number }[] = [];

  /** From the blow to the end of the beat. */
  const since = Math.max(0, (time - IMPACT) / (1 - IMPACT));
  const suffer = (id: SquadId) => {
    if (landed) acts.set(id, { clip: "hurt", time: since, towards: null });
  };
  /** Looks at what it is doing something to, unless that is one of its own. */
  const cast = (id: SquadId, goal: Hex) => {
    const own = findSquad(before, id);
    const foe = before.squads.some(
      ({ side, hex, health }) => health > 0 && side !== own?.side && sameHex(hex, goal),
    );
    acts.set(id, { clip: "cast", time, towards: foe ? placeOf(goal) : null });
  };

  /** Next to each other they lunge, from afar something flies. */
  const reach = (id: SquadId, goal: Hex) => {
    const from = findSquad(before, id);
    if (!from) return;
    const [start, end] = [placeOf(from.hex), placeOf(goal)];
    const far = distance(from.hex, goal) > 1;
    acts.set(id, { clip: far ? "shoot" : "strike", time, towards: end });
    if (far) {
      if (!landed) shot = between(start, end, time / IMPACT);
      return;
    }
    const out = landed ? (1 - time) / (1 - IMPACT) : time / IMPACT;
    squads.set(id, { at: between(start, end, 0.25 * out), alpha: 1 });
  };

  const ordered = ["orderGiven", "waveCame", "boonTaken"].includes(events[0]?.type ?? "");
  for (const event of events) {
    switch (event.type) {
      case "orderGiven": {
        // Everybody has heard it
        const own = before.squads.filter((squad) => squad.side === event.side && isStanding(squad));
        for (const { id } of own) acts.set(id, { clip: "win", time, towards: null });
        area.push(...event.ready.map((id) => hexOf(before, id)));
        break;
      }
      case "squadMoved":
      case "squadSlipped":
        squads.set(event.squad, { at: along(wayOf(event.squad, event.path), time), alpha: 1 });
        acts.set(event.squad, { clip: "move", time: time * (event.path.length - 1), towards: null });
        break;
      case "squadShoved":
        squads.set(event.target, {
          at: along(wayOf(event.target, event.path), 1 - (1 - time) ** 2),
          alpha: 1,
        });
        cast(event.squad, hexOf(before, event.target));
        acts.set(event.target, { clip: "hurt", time, towards: null });
        break;
      case "squadSank": {
        const [from, to] = [depthAt(before, event.squad), depthAt(after, event.squad)];
        const ground = placeOf(hexOf(before, event.squad));
        const at = lowered(ground, from + (to - from) * eased(time));
        // The mark of their side stays on top, and goes with them
        squads.set(event.squad, { at, alpha: 1, foot: event.lost && landed ? null : ground });
        acts.set(event.squad, { clip: "hurt", time: startled(time), towards: null });
        break;
      }
      case "squadRescued": {
        const [from, to] = [centreOf(event.target), placeOf(event.to)];
        const way = between(from, to, eased(time));
        squads.set(event.target, {
          at: { ...way, height: way.height + ARC * 4 * time * (1 - time) },
          alpha: 1,
        });
        acts.set(event.target, { clip: "hurt", time: startled(time), towards: null });
        acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.from) });
        break;
      }
      case "squadScared":
        squads.set(event.target, { at: along(event.path.map(placeOf), time), alpha: 1 });
        cast(event.squad, hexOf(before, event.target));
        acts.set(event.target, { clip: "move", time: time * (event.path.length - 1), towards: null });
        break;
      case "boonTaken":
        acts.set(event.squad, { clip: "win", time, towards: null });
        area.push(...event.changed.map(({ hex }) => hex));
        if (landed)
          for (const { id, hex } of event.changed)
            if (hexOf(before, id) !== hex) squads.set(id, { at: placeOf(hex), alpha: since });
        break;
      case "squadTrained":
        acts.set(event.target, { clip: "win", time, towards: null });
        break;
      case "squadCarried":
        squads.set(event.squad, { at: along(event.path.map(placeOf), time), alpha: 1 });
        acts.set(event.squad, { clip: "hurt", time, towards: null });
        break;
      case "waveCame":
      case "reservesCame":
        area.push(...event.squads.map(({ hex }) => hex));
        if (landed)
          for (const { id, hex } of event.squads) squads.set(id, { at: placeOf(hex), alpha: since });
        break;
      case "squadsSwapped": {
        // Both gone before either is seen again
        const there = time >= IMPACT;
        const alpha = there ? since : 1 - time / IMPACT;
        const { squad, target, from, to } = event;
        squads.set(squad, { at: placeOf(there ? to : from), alpha });
        squads.set(target, { at: placeOf(there ? from : to), alpha });
        area.push(from, to);
        break;
      }
      case "squadPassed": {
        // Gone at the one end before it is seen at the other
        const there = time >= IMPACT;
        const alpha = there ? since : 1 - time / IMPACT;
        squads.set(event.squad, { at: placeOf(there ? event.to : event.from), alpha });
        area.push(event.from, event.to);
        break;
      }
      case "areaStruck":
        reach(event.squad, event.target);
        area.push(...event.hexes);
        if (landed) bursts.push({ at: placeOf(event.target), part: since });
        break;
      case "obstacleRolled": {
        const { obstacle, path, lost } = event;
        const [from, goal] = [path[0] as Hex, path.at(-1) as Hex];
        const part = lost ? Math.min(1, time / FALLS_FROM) : time;
        const at = along(path.map(placeOf), part);
        rolling = {
          ...{ obstacle, from, goal, towards: placeOf(goal), part, steps: path.length - 1 },
          at: lost ? sunk(at, (time - FALLS_FROM) / (1 - FALLS_FROM)) : at,
        };
        acts.set(event.squad, { clip: "kick", time: Math.min(1, IMPACT + time), towards: placeOf(goal) });
        break;
      }
      case "bridgeFell":
        // Afterwards there is nothing left that could be marked
        if (!landed) area.push(...event.hexes);
        break;
      case "ringClosed":
        area.push(...event.hexes);
        break;
      case "omenSet":
        area.push(...event.hexes);
        acts.set(event.squad, { clip: "cast", time, towards: null });
        break;
      case "omenFell":
      case "stonesFell":
        area.push(...event.hexes);
        if (landed)
          for (const hex of spread(event.hexes, STONES)) bursts.push({ at: placeOf(hex), part: since });
        break;
      case "sleeperStirred":
        area.push(event.hex, ...event.hexes);
        if (landed && isBreath(event)) bursts.push({ at: placeOf(event.hex), part: since });
        break;
      case "groundGave":
        area.push(event.hex);
        break;
      case "pointWon":
        area.push(...goalHexes(before));
        break;
      case "groundBroke":
        area.push(...event.hexes);
        acts.set(event.squad, { clip: "cast", time, towards: null });
        if (landed) bursts.push({ at: centreOf(event.squad), part: since });
        break;
      case "groundTurned":
      case "floodCame":
      case "snowSlid":
      case "groundGrew":
        area.push(...event.changed.map(({ hex }) => hex));
        break;
      case "lightShone":
        area.push(...event.hexes);
        break;
      case "mirrorTurned":
        area.push(...event.hexes);
        acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
        break;
      case "dollPricked":
        area.push(event.hex, ...[hexOf(before, event.target)].flatMap((hex) => hex ?? []));
        acts.set(event.squad, { clip: "strike", time, towards: placeOf(event.hex) });
        break;
      case "glassTurned":
      case "totemTurned":
      case "fuseLit":
        area.push(event.hex);
        acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
        break;
      case "burdenLeft":
        area.push(event.hex);
        break;
      case "burdenTaken":
        area.push(event.hex);
        acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
        break;
      case "obstacleStruck":
        area.push(event.hex);
        acts.set(event.squad, { clip: "strike", time, towards: placeOf(event.hex) });
        break;
      case "leverPulled":
        area.push(...event.changed.map(({ hex }) => hex));
        acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
        break;
      case "lootTaken":
        area.push(event.hex);
        acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
        break;
      case "squadsTurned":
        for (const id of event.squads) acts.set(id, { clip: "cast", time, towards: null });
        break;
      case "captiveFreed":
        area.push(event.hex);
        acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
        if (landed) {
          squads.set(event.freed.id, { at: placeOf(event.hex), alpha: since });
          acts.set(event.freed.id, { clip: "win", time: since, towards: null });
        }
        break;
      case "engineFired": {
        area.push(...event.hexes);
        const [from, goal] = [placeOf(event.hex), placeOf(event.hexes.at(-1) ?? event.hex)];
        acts.set(event.squad, { clip: "kick", time, towards: from });
        if (!landed) shot = between(from, goal, time / IMPACT);
        break;
      }
      case "glovePunched": {
        area.push(event.to);
        const from = placeOf(event.hex);
        acts.set(event.squad, { clip: "kick", time, towards: from });
        if (!landed) shot = between(from, placeOf(event.to), time / IMPACT);
        break;
      }
      case "cakeThrown": {
        // In a high curve, and with the blow it is there
        const part = Math.min(1, time / IMPACT);
        const way = between(placeOf(event.hex), placeOf(event.to), part);
        acts.set(event.squad, { clip: "cast", time, towards: placeOf(event.hex) });
        if (!landed) shot = { ...way, height: way.height + ARC * 4 * part * (1 - part) };
        break;
      }
      case "boomerangThrown": {
        area.push(...event.hexes);
        const from = placeOf(event.hex);
        acts.set(event.squad, { clip: "kick", time: Math.min(1, time * 2), towards: from });
        // Home again after the blow: that is what it is known for
        shot = along([from, ...event.hexes.map(placeOf), from], time);
        break;
      }
      case "bedUsed":
        area.push(event.hex);
        // Flat on their back
        acts.set(event.squad, { clip: "fall", time, towards: null });
        break;
      case "tubSpilled": {
        const [next] = event.hexes;
        area.push(...event.hexes);
        acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
        // Emptied it is gone, or it would lie on whoever stands there
        if (landed) break;
        const part = 0.6 * (time / IMPACT) ** 2;
        if (next) falling = { obstacle: event.obstacle, foot: event.hex, towards: placeOf(next), part };
        break;
      }
      case "raftsDrifted":
        afloat = { moves: event.moves, landed };
        for (const { id, hex } of before.squads.filter(isStanding)) {
          const move = event.moves.find(({ from }) => sameHex(from, hex));
          if (move) squads.set(id, { at: between(placeOf(hex), placeOf(move.to), eased(time)), alpha: 1 });
        }
        break;
      case "spoutsBlew":
        area.push(...event.hexes);
        for (const { id, from, to } of event.moves) {
          const way = between(placeOf(from), placeOf(to), eased(time));
          squads.set(id, {
            at: { ...way, height: way.height + 1.5 * ARC * 4 * time * (1 - time) },
            alpha: 1,
          });
          acts.set(id, { clip: "hurt", time, towards: null });
        }
        break;
      case "ringSpun":
        // The heavy thing begins to move first, and stops with a jolt
        for (const { id, from, to } of event.moves) {
          squads.set(id, { at: between(placeOf(from), placeOf(to), eased(time)), alpha: 1 });
          acts.set(id, { clip: id === event.squad ? "kick" : "hurt", time, towards: null });
        }
        if (!event.moves.some(({ id }) => id === event.squad))
          acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
        break;
      case "boomSounded":
        area.push(...hexesAround(before, event.hex, event.radius));
        acts.set(event.squad, { clip: "strike", time, towards: placeOf(event.hex) });
        // A wave that runs outwards would say the opposite
        if (landed && !event.pulls) bursts.push({ at: placeOf(event.hex), part: since });
        break;
      case "obstacleRammed":
        area.push(event.hex);
        break;
      case "obstacleToppled": {
        const [next] = event.hexes;
        area.push(...event.hexes);
        // Slowly at first, and down with the blow
        const part = Math.min(1, time / IMPACT) ** 2;
        if (next) falling = { obstacle: event.obstacle, foot: event.hex, towards: placeOf(next), part };
        break;
      }
      case "squadBounced": {
        const way = between(placeOf(event.from), placeOf(event.to), time);
        const at = { ...way, height: way.height + ARC * 4 * time * (1 - time) };
        squads.set(event.squad, { at, alpha: 1 });
        acts.set(event.squad, { clip: "hurt", time, towards: null });
        if (event.by) cast(event.by, event.from);
        break;
      }
      case "squadHurled": {
        // Down in the moment in which it hurts
        const part = Math.min(1, time / IMPACT);
        const way = between(placeOf(event.from), placeOf(event.to), part);
        const at = { ...way, height: way.height + 2 * ARC * 4 * part * (1 - part) };
        squads.set(event.squad, { at, alpha: 1 });
        acts.set(event.squad, { clip: "hurt", time: part, towards: null });
        area.push(...event.hexes);
        if (landed) bursts.push({ at: placeOf(event.to), part: since });
        break;
      }
      case "plantSnapped":
      case "hitSpared":
        area.push(event.hex);
        break;
      case "squadTossed": {
        const way = between(placeOf(event.from), placeOf(event.to), time);
        // Higher than whoever only bounces off something: this is what it is there for
        const at = { ...way, height: way.height + 1.5 * ARC * 4 * time * (1 - time) };
        squads.set(event.squad, { at, alpha: 1 });
        acts.set(event.squad, { clip: "hurt", time, towards: null });
        break;
      }
      case "obstacleBurst":
        if (event.shot && event.squad) reach(event.squad, event.hex);
        area.push(...event.hexes);
        if (landed && !event.gentle) bursts.push({ at: placeOf(event.hex), part: since });
        break;
      case "squadHit":
        if (!ordered && !isBlast(events[0])) reach(event.squad, hexOf(before, event.target));
        suffer(event.target);
        if (landed) squads.set(event.target, { at: shaken(centreOf(event.target), time), alpha: 1 });
        break;
      case "squadFell":
      case "squadHarmed":
      case "squadCrashed":
      case "trapSprung":
      case "poisonHurt":
      case "swarmStung":
      case "sideRetreated":
        if (event.type === "squadFell" && event.deep) {
          squads.set(event.squad, { at: sunk(centreOf(event.squad), time), alpha: 1 });
          acts.set(event.squad, { clip: "hurt", time, towards: null });
          break;
        }
        if (event.type === "sideRetreated") {
          flag = { side: event.side, part: Math.min(1, time / FLAG_UP) };
        }
        if (event.type === "squadCrashed" && event.by) cast(event.by, hexOf(before, event.squad));
        suffer(event.squad);
        if (landed) squads.set(event.squad, { at: shaken(centreOf(event.squad), time), alpha: 1 });
        break;
      case "spellCast":
        area.push(event.target);
        cast(event.squad, event.target);
        break;
      case "terrainChanged":
      case "trapSet":
        area.push(event.hex);
        cast(event.squad, event.hex);
        break;
      case "hexesDarkened": {
        area.push(...event.hexes);
        cast(event.squad, event.target);
        break;
      }
      case "barrierRaised":
      case "wallRaised":
        area.push(...event.hexes);
        // The first one is the target
        cast(event.squad, event.hexes[0] ?? hexOf(before, event.squad));
        break;
      case "squadHealed":
        // It is striking already
        if (isBite(events[0], event) || events[0]?.type === "bedUsed") break;
        area.push(hexOf(before, event.target));
        if (!ordered) cast(event.squad, hexOf(before, event.target));
        break;
      case "squadShielded":
      case "squadPoisoned":
      case "squadRoused":
      case "weaponImbued":
      case "squadWarded":
      case "squadRobbed":
      case "squadStunned":
        if (events[0]?.type === "bedUsed") break;
        area.push(hexOf(before, event.target));
        if (events[0]?.type === "cakeThrown") {
          suffer(event.target);
          break;
        }
        if (!ordered) cast(event.squad, hexOf(before, event.target));
        break;
      case "squadSummoned": {
        const { id, hex } = event.summoned;
        area.push(hex);
        cast(event.squad, hex);
        if (landed) squads.set(id, { at: placeOf(hex), alpha: since });
        break;
      }
      case "squadFaded":
        squads.set(event.squad, { at: centreOf(event.squad), alpha: 1 - time });
        break;
      case "turnLost":
        suffer(event.squad);
        break;
      case "squadRouted": {
        // Already on its way down
        if (events.some((other) => (other.type === "squadFell" && other.deep) || other.type === "squadSank"))
          break;
        const at = squads.get(event.squad)?.at ?? centreOf(event.squad);
        const alpha = 1 - Math.max(0, time - FADE_FROM) / (1 - FADE_FROM);
        // Without health it would no longer be drawn: the entry keeps it on the board until it has faded
        squads.set(event.squad, { at, alpha });
        acts.set(event.squad, { clip: "fall", time: since, towards: null });
        break;
      }
    }
  }
  return {
    beat,
    time,
    battle: landed ? after : before,
    squads,
    acts,
    shot,
    area,
    rolling,
    falling,
    afloat,
    bursts,
    labels: landed ? labels : [],
    rise: since,
    flag,
  };
}

/** How far a squad has its white flag up. Only who gave up still stands on the side that has lost. */
export function flagOf(battle: BattleState, frame: Pick<Frame, "flag"> | null, squad: Squad): number {
  if (!isStanding(squad)) return 0;
  if (frame?.flag?.side === squad.side) return frame.flag.part;
  return battle.winner && battle.winner !== squad.side ? 1 : 0;
}

const hexOf = (battle: BattleState, id: SquadId): Hex => findSquad(battle, id)?.hex ?? { q: 0, r: 0 };

function between(from: Spot, to: Spot, part: number): Spot {
  const mix = (start: number, end: number) => start + (end - start) * part;
  return { x: mix(from.x, to.x), y: mix(from.y, to.y), height: mix(from.height, to.height) };
}

/** Slow at the beginning and at the end. */
export const eased = (time: number): number => time * time * (3 - 2 * time);

/** The end of a hit without the blow: nobody has struck them. */
const startled = (time: number): number => 0.35 + 0.65 * time;

/** Falling out of sight. */
const sunk = (spot: Spot, time: number): Spot => lowered(spot, 16 * Math.max(0, time) ** 2);

/** How far below the ground somebody stands after so many turns in quicksand, in levels: to the ankles, to the waist, and gone. */
const DEPTHS = [0, 0.5, 1.25, 3.6];
export const lowered = (spot: Spot, levels: number): Spot => ({ ...spot, height: spot.height - levels });
export const depthOf = (squad: Pick<Squad, "sunk"> | undefined): number => DEPTHS[squad?.sunk ?? 0] ?? 0;

export function along(path: readonly Spot[], time: number): Spot {
  const way = time * (path.length - 1);
  const step = Math.min(Math.floor(way), path.length - 2);
  const [from, to] = [path[Math.max(0, step)], path[step + 1]];
  if (!from || !to) return path[0] ?? { x: 0, y: 0, height: 0 };
  return between(from, to, way - step);
}

function shaken({ x, y, height }: Spot, time: number): Spot {
  return { x: x + Math.sin(time * 40) * 4 * (1 - time), y, height };
}
