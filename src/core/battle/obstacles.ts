// What stands on the board besides squads (GAME_DESIGN §6): kicking and shooting at it, and what goes off then.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { distance, type Hex, type HexKey, hexKey, sameHex } from "../hex.ts";
import { obstacleDef, type Rules, terrainDef } from "../rules.ts";
import { burstDamageOf, shootsTo } from "./attack.ts";
import { bedsOf } from "./beds.ts";
import { sound } from "./boom.ts";
import { heldBy } from "./bridge.ts";
import { freeCaptive } from "./captive.ts";
import { isSlippery } from "./effects.ts";
import { afterFiring, boltPath, type EngineDef } from "./engine.ts";
import { burst, explode, stepFrom } from "./explode.ts";
import { takeUp } from "./fetch.ts";
import { light } from "./fuse.ts";
import { turnGlass } from "./glass.ts";
import { hew } from "./hew.ts";
import { hurl } from "./hurl.ts";
import { pullLever } from "./lever.ts";
import { turnMirror } from "./light.ts";
import { loop } from "./loop.ts";
import { openChest } from "./loot.ts";
import { evenLuck, type Luck } from "./luck.ts";
import { nap } from "./nap.ts";
import { pelt } from "./pelt.ts";
import { prick } from "./prick.ts";
import { punch } from "./punch.ts";
import { reel } from "./reel.ts";
import { ride } from "./ride.ts";
import { claim } from "./serve.ts";
import { moveAlong, wayFrom } from "./shove.ts";
import { spice } from "./spice.ts";
import { spill } from "./spill.ts";
import { spin } from "./spin.ts";
import { type BattleState, heightAt, isStanding, type Squad } from "./state.ts";
import { swap } from "./swap.ts";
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
    fuse,
    swaps,
    pricks,
    serves,
    hurls,
    punches,
    pelts,
    spills,
    loops,
    naps,
    reels,
    spices,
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
  if (swaps)
    return away === 1 ? swap(rules, battle, squad, { obstacle: id, hex, reach: swaps }) : "outOfRange";
  if (pricks) return away === 1 ? prick(battle, squad, { obstacle: id, hex, pricks }) : "outOfRange";
  if (serves) return away === 1 ? claim(battle, squad, { obstacle: id, hex, serves }) : "outOfRange";
  if (hurls)
    return away === 1 ? hurl(rules, battle, squad, { obstacle: id, hex, hurls }, luck) : "outOfRange";
  if (punches)
    return away === 1 ? punch(rules, battle, squad, { obstacle: id, hex, punches }, luck) : "outOfRange";
  if (pelts) return away === 1 ? pelt(rules, battle, squad, { obstacle: id, hex, pelts }) : "outOfRange";
  if (spills) return away === 1 ? spill(rules, battle, squad, { obstacle: id, hex, spills }) : "outOfRange";
  if (loops)
    return away === 1 ? loop(rules, battle, squad, { obstacle: id, hex, loops }, luck) : "outOfRange";
  if (naps) return away === 1 ? nap(rules, battle, squad, { obstacle: id, hex, naps }) : "outOfRange";
  if (reels) return away === 1 ? reel(rules, battle, squad, { obstacle: id, hex, reels }) : "outOfRange";
  if (spices) return away === 1 ? spice(battle, squad, { obstacle: id, hex, spices }) : "outOfRange";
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
  // It burns already, or it does now
  if (fuse)
    return fuse.lights ? light(battle, squad, { obstacle: id, hex, leaves: fuse.lights }) : "noEffect";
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
  const { blast, rams, fuse, swells } = obstacleDef(rules, id);
  const goesOff = lit || (struck && blast !== undefined && !fuse);
  // There is no room for it to roll, but it burns
  if (path.length === 1 && fuse?.lights)
    return light(before, squad, { obstacle: id, hex: start, leaves: fuse.lights });
  // Not in front of one's own feet, and what is to hit hard needs a run-up
  if (path.length === 1) return goesOff || (struck && rams) ? "tooClose" : "noRoom";

  const { [hexKey(start)]: _, ...others } = before.obstacles;
  const grown = struck || lost ? undefined : swells?.into;
  // What falls apart on whatever it hits is gone before that counts
  const obstacles = lost || (struck && swells) ? others : { ...others, [hexKey(at)]: grown ?? id };
  const battle = { ...before, obstacles };
  const rolled: BattleEvent = {
    ...{ type: "obstacleRolled", squad: squad.id, obstacle: id, path, lost },
    ...(grown !== undefined && { leaves: grown }),
  };
  if (struck && rams) {
    const hex = { q: at.q + step.q, r: at.r + step.r };
    const hit = ram(
      rules,
      battle,
      squad,
      { obstacle: id, from: at, hex, rolled: path.length - 1, rams },
      luck,
    );
    if (!swells) return { ...hit, events: [rolled, ...hit.events] };
    // With the blow, not after whoever has been pushed on
    const [blow, ...rest] = hit.events;
    const apart: BattleEvent = { type: "obstacleBroken", obstacle: id, hex: at };
    return { ...hit, events: [rolled, ...(blow ? [blow] : []), apart, ...rest] };
  }
  if (!goesOff) {
    if (!fuse?.lights || lost) return { battle, events: [rolled] };
    const after = light(battle, squad, { obstacle: id, hex: at, leaves: fuse.lights });
    return { ...after, events: [rolled, ...after.events] };
  }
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
