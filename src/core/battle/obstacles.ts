// What stands on the board besides squads (GAME_DESIGN §6): kicking and shooting at it, and what goes off then.
import type { BurnDef, ObstacleDef, PoisonDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { distance, type Hex, type HexKey, hexKey, line, neighbours, sameHex } from "../hex.ts";
import { obstacleDef, type Rules, terrainDef } from "../rules.ts";
import { burstDamageOf, shootsTo } from "./attack.ts";
import { letGo } from "./avalanche.ts";
import { bedsOf, release } from "./beds.ts";
import { sound } from "./boom.ts";
import { dropBridges, heldBy } from "./bridge.ts";
import { freeCaptive } from "./captive.ts";
import { giveWayAt, isSlippery, poisoned, routed, struck } from "./effects.ts";
import { afterFiring, boltPath, type EngineDef } from "./engine.ts";
import { takeUp } from "./fetch.ts";
import { ignite } from "./fire.ts";
import { coverGround } from "./freeze.ts";
import { turnGlass } from "./glass.ts";
import { hew } from "./hew.ts";
import { loose } from "./hive.ts";
import { pullLever } from "./lever.ts";
import { turnMirror } from "./light.ts";
import { openChest } from "./loot.ts";
import { evenLuck, type Luck, withLuck } from "./luck.ts";
import { withShades } from "./mist.ts";
import { ride } from "./ride.ts";
import { moveAlong, wayFrom } from "./shove.ts";
import { spin } from "./spin.ts";
import { type BattleState, findSquad, heightAt, isStanding, type Squad } from "./state.ts";
import { holdsOut } from "./wind.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/** Hexes of obstacles the squad can do something to from where it stands. */
export function obstacleTargets(rules: Rules, battle: BattleState, squad: Squad): Hex[] {
  return (Object.keys(battle.obstacles) as HexKey[])
    .flatMap((key) => battle.board[key]?.hex ?? [])
    .filter((hex) => typeof hitObstacle(rules, battle, squad, hex, evenLuck) !== "string");
}

export function hitObstacle(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  target: Hex,
  luck: Luck,
): Step | RuleError {
  const id = battle.obstacles[hexKey(target)];
  if (!id) return "noTarget";
  // Built anew: the hex comes from a command
  const hex = { q: target.q, r: target.r };
  const def = obstacleDef(rules, id);
  const {
    roll,
    blast,
    lever,
    loot,
    captive,
    fires,
    booms,
    topples,
    spins,
    holds,
    rides,
    swarms,
    tethers,
    mirrors,
    yields,
    carried,
    sands,
  } = def;
  const away = distance(squad.hex, hex);
  if (lever) return away === 1 ? pullLever(rules, battle, squad, { obstacle: id, hex, lever }) : "outOfRange";
  if (loot) return away === 1 ? openChest(battle, squad, { obstacle: id, hex, loot }) : "outOfRange";
  if (captive)
    return away === 1 ? freeCaptive(rules, battle, squad, { obstacle: id, hex, captive }) : "outOfRange";
  if (fires)
    return away === 1 ? fire(rules, battle, squad, { obstacle: id, hex, fires }, luck) : "outOfRange";
  if (booms) return away === 1 ? sound(rules, battle, squad, { obstacle: id, hex, booms }) : "outOfRange";
  if (spins) return away === 1 ? spin(rules, battle, squad, { obstacle: id, hex, spins }) : "outOfRange";
  if (mirrors)
    return away === 1
      ? turnMirror(rules, battle, squad, { obstacle: id, hex, leaves: mirrors.next })
      : "outOfRange";
  if (sands) return away === 1 ? turnGlass(rules, battle, squad, { obstacle: id, hex, sands }) : "outOfRange";
  if (carried) return away === 1 ? takeUp(battle, squad, { obstacle: id, hex }) : "outOfRange";
  if (yields)
    return away === 1 ? hew(battle, squad, { obstacle: id, hex, leaves: yields.leaves }) : "outOfRange";
  if (rides) {
    if (away !== 1) return "outOfRange";
    return ride(rules, battle, squad, { obstacle: id, hex, rides }, (now, on, way, attack) => {
      const damage = (other: Squad) => burstDamageOf(rules, now, other, attack);
      return explode(rules, now, squad, { hexes: [on], damage, way }, luck);
    });
  }
  if (holds) {
    if (away !== 1) return "outOfRange";
    return bedsOf(rules, battle).length > 0 ? burst(rules, battle, squad, hex, false, luck) : "noEffect";
  }
  if (tethers) {
    if (away !== 1) return "outOfRange";
    const held = heldBy(rules, battle, hex);
    if (held.length === 0) return "noEffect";
    // Nobody saws off the branch they are sitting on
    if (held.some((one) => sameHex(one, squad.hex))) return "tooClose";
    return burst(rules, battle, squad, hex, false, luck);
  }
  if (topples) {
    if (away !== 1) return "outOfRange";
    const way = stepFrom(squad.hex, hex);
    const fallen = explode(rules, battle, squad, { hexes: [hex], damage: () => 0, way }, luck);
    return fallen.events.length > 0 ? fallen : "noRoom";
  }
  if (swarms && away === 1) return burst(rules, battle, squad, hex, false, luck);
  if (away === 1 && roll) return kick(rules, battle, squad, id, hex, roll, luck);
  if (away > 1 && !shootsTo(rules, battle, squad, hex)) return "outOfRange";
  if (swarms) return burst(rules, battle, squad, hex, true, luck);
  if (!blast) return "noEffect";
  return away <= blast.radius ? "tooClose" : burst(rules, battle, squad, hex, true, luck);
}

/** Straight away from the squad until its way is over or something is in it. Only against that, or in fire, it goes off. */
function kick(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  id: string,
  start: Hex,
  roll: number,
  luck: Luck,
): Step | RuleError {
  const step = { q: start.q - squad.hex.q, r: start.r - squad.hex.r };
  const path: Hex[] = [start];
  let at = start;
  let [struck, lost, lit] = [false, false, false];
  while ((path.length <= roll || isSlippery(rules, before, at)) && !lost) {
    const next = { q: at.q + step.q, r: at.r + step.r };
    const key = hexKey(next);
    const field = before.board[key];
    if (!field || field.height > heightAt(before, at)) break;
    struck =
      before.obstacles[key] !== undefined ||
      before.squads.some((other) => isStanding(other) && hexKey(other.hex) === key);
    if (struck) break;
    const { moveCost, chasm } = terrainDef(rules, field.terrain);
    if (moveCost === null && !chasm) break;
    lost = chasm === true;
    path.push(next);
    at = next;
    lit = !lost && before.fires[hexKey(next)] !== undefined && obstacleDef(rules, id).blast !== undefined;
    if (lit) break;
  }
  const { blast, rams } = obstacleDef(rules, id);
  const goesOff = lit || (struck && blast !== undefined);
  // Not in front of one's own feet, and what is to hit hard needs a run-up
  if (path.length === 1) return goesOff || (struck && rams) ? "tooClose" : "noRoom";

  const { [hexKey(start)]: _, ...others } = before.obstacles;
  const obstacles = lost ? others : { ...others, [hexKey(at)]: id };
  const battle = { ...before, obstacles };
  const rolled: BattleEvent = { type: "obstacleRolled", squad: squad.id, obstacle: id, path, lost };
  if (struck && rams) {
    const hex = { q: at.q + step.q, r: at.r + step.r };
    const hit = ram(
      rules,
      battle,
      squad,
      { obstacle: id, from: at, hex, rolled: path.length - 1, rams },
      luck,
    );
    return { ...hit, events: [rolled, ...hit.events] };
  }
  if (!goesOff) return { battle, events: [rolled] };
  const after = burst(rules, battle, squad, at, false, luck);
  return { ...after, events: [rolled, ...after.events] };
}

type Ram = {
  readonly obstacle: string;
  /** Where it has stopped, and what it has hit. */
  readonly from: Hex;
  readonly hex: Hex;
  readonly rolled: number;
  readonly rams: NonNullable<ObstacleDef["rams"]>;
};

/** Harder with each hex of run-up. Whoever still stands is pushed on, straight away from it. */
function ram(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  { obstacle, from, hex, rolled, rams }: Ram,
  luck: Luck,
): Step {
  const attack = rams.attack + rams.gains * rolled;
  const damage = (other: Squad) => burstDamageOf(rules, before, other, attack);
  const after = explode(rules, before, squad, { hexes: [hex], damage, way: stepFrom(from, hex) }, luck);
  // A wall: it only stops
  if (after.events.length === 0) return after;
  const events: BattleEvent[] = [{ type: "obstacleRammed", squad: squad.id, obstacle, hex }, ...after.events];
  const target = after.battle.squads.find((other) => isStanding(other) && sameHex(other.hex, hex));
  if (!target || holdsOut(rules, target)) return { battle: after.battle, events };
  const moved = moveAlong(rules, after.battle, target, wayFrom(from, hex, rams.force), rams.force);
  if (!moved) return { battle: after.battle, events };
  if (moved.path.length > 1) events.push({ type: "squadCarried", squad: target.id, path: moved.path });
  return { battle: moved.battle, events: [...events, ...moved.events] };
}

/** Everybody on the way of the bolt is hit, and what it strikes goes off or breaks as by any blast. */
function fire(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  { obstacle, hex, fires }: { obstacle: string; hex: Hex; fires: EngineDef },
  luck: Luck,
): Step | RuleError {
  const hexes = boltPath(before, squad.hex, hex, fires);
  const damage = (other: Squad) => burstDamageOf(rules, before, other, fires.attack);
  const { leaves } = fires;
  const way = stepFrom(squad.hex, hex);
  const struck = explode(rules, afterFiring(before, { hex, leaves }), squad, { hexes, damage, way }, luck);
  // A bolt into the void would only be a mistake
  if (struck.events.length === 0) return "noEffect";
  const fired: BattleEvent = { type: "engineFired", squad: squad.id, obstacle, hex, hexes, leaves };
  return { battle: struck.battle, events: [fired, ...struck.events] };
}

export function hexesAround(battle: BattleState, center: Hex, radius: number): Hex[] {
  return Object.values(battle.board)
    .map(({ hex }) => hex)
    .filter((hex) => distance(hex, center) <= radius);
}

/** One hex on in this direction, if `to` is right beside `from`. */
const stepFrom = (from: Hex, to: Hex): Hex => ({ q: to.q - from.q, r: to.r - from.r });

/** Straight away from the middle of a blast. Null: right in it, so it stays upright. */
function awayFrom(middle: Hex | undefined, hex: Hex): Hex | null {
  const before = middle && line(hex, middle)[1];
  return before ? stepFrom(before, hex) : null;
}

/** What a column on `foot` falls on. Empty: it cannot fall there. */
function fallOf({ board }: BattleState, foot: Hex, way: Hex, reach: number): Hex[] {
  const hexes: Hex[] = [];
  for (let steps = 1; steps <= reach; steps++) {
    const hex = { q: foot.q + way.q * steps, r: foot.r + way.r * steps };
    const field = board[hexKey(hex)];
    if (!field || field.height > (board[hexKey(foot)]?.height ?? 0)) break;
    hexes.push(hex);
  }
  return hexes;
}

/** With all wet ground that hangs together with one of them: there a shock goes on and on. */
function conducted(rules: Rules, { board }: BattleState, first: readonly Hex[]): Hex[] {
  const isWet = (hex: Hex) => {
    const field = board[hexKey(hex)];
    return field !== undefined && terrainDef(rules, field.terrain).wet === true;
  };
  const hexes = [...first];
  const seen = new Set(hexes.map(hexKey));
  // Grows while it is walked through
  for (const hex of hexes) {
    if (!isWet(hex)) continue;
    for (const next of neighbours(hex)) {
      if (seen.has(hexKey(next)) || !isWet(next)) continue;
      seen.add(hexKey(next));
      hexes.push(next);
    }
  }
  return hexes;
}

type Area = {
  readonly hexes: readonly Hex[];
  readonly damage: (target: Squad) => number;
  /** Only a shot at the obstacle that stands there. */
  readonly shot?: boolean;
  readonly burn?: BurnDef;
  readonly poison?: PoisonDef;
  /** What the ground turns into. */
  readonly to?: string;
  /** Rounds that smoke lies there. */
  readonly smokes?: number;
  /** Where it throws over what can fall: one step, or away from its middle. */
  readonly way?: Hex;
  readonly middle?: Hex;
  /** Rotten ground does not survive it. */
  readonly shakes?: boolean;
  /** Snow on a slope does not stay where it is. */
  readonly loud?: boolean;
};

/** The obstacle on this hex goes off. */
function burst(rules: Rules, battle: BattleState, squad: Squad, hex: Hex, shot: boolean, luck: Luck): Step {
  return explode(rules, battle, squad, { hexes: [hex], damage: () => 0, shot }, luck);
}

/**
 * Whatever `first` reaches: squads are hurt, obstacles break or go off, and those reach further. However many blasts
 * reach a squad, only the strongest counts. All of it is worked out from the battle before.
 */
export function explode(rules: Rules, before: BattleState, squad: Squad, first: Area, luck: Luck): Step {
  const areas: Area[] = [first];
  const events: BattleEvent[] = [];
  const obstacles = { ...before.obstacles };
  let broken = false;
  const cut: Hex[] = [];
  const hives: { readonly hex: Hex; readonly swarms: number }[] = [];
  // Grows while it is walked through
  for (const { hexes, shot = false, way, middle } of areas) {
    for (const hex of hexes) {
      const obstacle = obstacles[hexKey(hex)];
      if (!obstacle) continue;
      const { blast, breaks, yields, topples, holds, swarms, tethers } = obstacleDef(rules, obstacle);
      if (topples) {
        const on = way ?? awayFrom(middle, hex);
        const fallen = on ? fallOf(before, hex, on, topples.reach) : [];
        if (!on || fallen.length === 0) continue;
        delete obstacles[hexKey(hex)];
        const damage = (other: Squad) => burstDamageOf(rules, before, other, topples.attack);
        areas.push({ hexes: fallen, damage, shakes: true, way: on });
        events.push({ type: "obstacleToppled", squad: squad.id, obstacle, hex, hexes: fallen });
        continue;
      }
      if (!blast && !breaks && !yields && !holds && !swarms && !tethers) continue;
      if (tethers) cut.push(...heldBy(rules, before, hex));
      if (swarms) hives.push({ hex, swarms });
      if (holds) broken = true;
      delete obstacles[hexKey(hex)];
      if (!blast) {
        events.push({ type: "obstacleBroken", obstacle, hex });
        continue;
      }
      const { attack, burn, poison, to, smokes, shocks = false } = blast;
      const around = hexesAround(before, hex, blast.radius);
      const reached = shocks ? conducted(rules, before, around) : around;
      const damage = (other: Squad) => (attack > 0 ? burstDamageOf(rules, before, other, attack) : 0);
      const shakes = attack > 0 && !shocks;
      const more = {
        ...(burn && { burn }),
        ...(poison && { poison }),
        ...(to && { to }),
        ...(smokes && { smokes }),
      };
      areas.push({ hexes: reached, damage, shakes, loud: attack > 0, middle: hex, ...more });
      events.push({
        ...{ type: "obstacleBurst", squad: squad.id, obstacle, hex, hexes: reached, shot },
        ...(attack === 0 && { gentle: true }),
        ...(shocks && { shocks: true as const }),
      });
    }
  }
  let battle: BattleState = events.length > 0 ? { ...before, obstacles } : before;
  const strongest = strongestHits(before, areas);
  for (const other of before.squads) {
    const damage = strongest.get(other.id);
    if (!damage) continue;
    const hit = struck(battle, other.id, withLuck(before, damage, luck, false));
    battle = hit.battle;
    events.push(
      { type: "squadHit", squad: squad.id, target: other.id, ...hit.loss, counter: false },
      ...routed(hit.loss.health, other.id),
    );
  }
  for (const { hexes, burn, poison, to, smokes } of areas) {
    for (const { id, hex } of poison ? before.squads : []) {
      const other = findSquad(battle, id);
      if (!poison || !other || !isStanding(other) || !hexes.some((one) => sameHex(one, hex))) continue;
      const after = poisoned(battle, squad.id, other, poison);
      if (!after) continue;
      battle = after.battle;
      events.push(...after.events);
    }
    if (to) {
      const covered = coverGround(rules, battle, hexes, to);
      battle = covered.battle;
      events.push(...covered.events);
    }
    if (smokes) {
      const covered = hexes.filter((hex) => {
        const field = battle.board[hexKey(hex)];
        return field && terrainDef(rules, field.terrain).moveCost !== null;
      });
      const rose = { type: "steamRose", hexes: covered, until: battle.round + smokes, smoke: true } as const;
      battle = withShades(battle, rose);
      events.push(rose);
    }
    if (!burn) continue;
    const lit = ignite(rules, battle, hexes, burn);
    battle = lit.battle;
    events.push(...lit.events);
  }
  // Last of all, and once for each hex, however many blasts have reached it
  const shaken = areas.flatMap(({ hexes, shakes }) => (shakes ? hexes : []));
  for (const hex of new Map(shaken.map((one) => [hexKey(one), one])).values()) {
    const given = giveWayAt(rules, battle, hex, null);
    battle = given.battle;
    events.push(...given.events);
  }
  const fallen = dropBridges(rules, battle, cut);
  battle = fallen.battle;
  events.push(...fallen.events);
  for (const { hex, swarms } of hives) {
    // Whoever the blast has taken needs no bees any more
    const after = loose(battle, hex, swarms);
    battle = after.battle;
    events.push(...after.events);
  }
  const slid = letGo(
    rules,
    battle,
    areas.flatMap(({ hexes, loud }) => (loud ? hexes : [])),
  );
  battle = slid.battle;
  events.push(...slid.events);
  if (!broken) return { battle, events };
  // The water needs longer than the blast
  const flooded = release(rules, battle, squad.id);
  return { battle: flooded.battle, events: [...events, ...flooded.events] };
}

function strongestHits({ squads }: BattleState, areas: readonly Area[]): Map<string, number> {
  const strongest = new Map<string, number>();
  for (const { hexes, damage } of areas) {
    const reached = new Set(hexes.map(hexKey));
    for (const other of squads) {
      if (!isStanding(other) || !reached.has(hexKey(other.hex))) continue;
      strongest.set(other.id, Math.max(strongest.get(other.id) ?? 0, damage(other)));
    }
  }
  return strongest;
}
