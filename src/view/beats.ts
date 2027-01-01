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

/** When a blow lands: only then health and terrain change. */
export const IMPACT = 0.35;
const DEED = 600;
/** Everything stands still for a moment: at any blow, at one that takes a third of the health and more, at the last one. */
const HOLD = { light: 40, heavy: 110, last: 420 };
/** Fire and smoke need their time. */
const BLAST = 1000;
/** One column brings down the next: quick, or it would not look like one movement. */
const TOPPLE = 760;
const PER_STEP = 220;
const PER_ROLL = 170;
/** Of the time an obstacle takes to roll into a chasm. */
export const FALLS_FROM = 0.5;
/** Time to fall over. */
const ROUTED = 600;
/** Longer than any blow: a battle ends with it, and nobody should miss why. */
const SURRENDER = 1600;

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

export const isBreath = (lead: BattleEvent | undefined): boolean =>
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
  if (lead.type === "potTasted") return next?.type === "weaponImbued";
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
