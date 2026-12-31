// How good a battle looks for one side: health, threat, position (ARCHITECTURE §6). Integers only.
import { breathHarm } from "../../core/battle/doze.ts";
import { fervourOf } from "../../core/battle/fervour.ts";
import { blastHarm, burningDown } from "../../core/battle/fuse.ts";
import { balanceOf, type Circle, circlesOf, leaderOf } from "../../core/battle/goal.ts";
import { raysOf } from "../../core/battle/light.ts";
import { moraleOf } from "../../core/battle/morale.ts";
import { omenHarm } from "../../core/battle/omen.ts";
import { rallyAt } from "../../core/battle/rally.ts";
import { turningAt } from "../../core/battle/rhythm.ts";
import { servedAt } from "../../core/battle/serve.ts";
import { paceOf } from "../../core/battle/sink.ts";
import { biteHarm } from "../../core/battle/snap.ts";
import { isAlone } from "../../core/battle/snatch.ts";
import { goatFor } from "../../core/battle/spare.ts";
import { growingAt } from "../../core/battle/spreading.ts";
import {
  type BattleState,
  heightAt,
  isStanding,
  otherSide,
  type Side,
  type Squad,
} from "../../core/battle/state.ts";
import { strikesAt } from "../../core/battle/strikes.ts";
import { isBearer, isVital } from "../../core/battle/task.ts";
import { burnsWith } from "../../core/battle/weapon.ts";
import { gustAt, gustHarm, holdsOut } from "../../core/battle/wind.ts";
import { distance, type Hex, type HexKey, hexKey } from "../../core/hex.ts";
import { type Rules, terrainDef } from "../../core/rules.ts";
import type { Distances, Profile } from "./distances.ts";
import { errand, hasTime, isPressed } from "./errand.ts";
import { landings, nearer, perils } from "./perils.ts";
import { tossHarm } from "./seesaws.ts";
import { sinkingAway } from "./sinking.ts";

/** More than everything else together. */
const VICTORY = 1_000_000;
/** One point of health. The unit in which all others are measured. */
const HEALTH = 10;
/** A shield may never be needed. Counts 1 less every third round, or two sides could hide behind theirs forever. */
const SHIELD = 7;
const SHIELD_ROUNDS = 3;
/** A hit that will do nothing, in points of a shield: a little less than most of them take. */
const WARD = 7;
/** One point of damage that the next attack does on top. Less than damage done, so that somebody uses it at last. */
const FORCE = 6;
/** Each attack of a frozen weapon: about what the answers would have cost, less than half because not everybody is answered. */
const CHILLED = 30;
/** For a squad that still stands, whatever its health: it can act and it blocks. */
const PRESENCE = 60;
/** The same, for each point of its attack. */
const PRESENCE_ATTACK = 6;
/** One point of spell power. Keeps heroes from casting for a trifle. */
const POWER = 12;
/** One point of damage a squad could do with its next turn. Less than damage done: the target may be gone. */
const THREAT = 4;
/** Could rout its target. */
const THREAT_ROUT = 30;
/** So many turns pass, more or less, until somebody has got rid of bees. */
const SWARM_TURNS = 3;
/** One turn of reloading. Only decides between equals: nobody uses up an ability for nothing. */
const RELOAD = 1;
/** For each point of its attack, of a squad that loses its next turn: about what a blow would have cost, besides the threat. */
const STUNNED = 5;
const HEIGHT = 3;
/** Percent of its attack that a squad gains beside a banner, for one point. */
const RALLY = 25;
/** Percent of cover for one point. */
const COVER = 6;
/** One point of harm of a trap that an enemy is close to. Less than a blow: they can go around it. */
const TRAP = 3;
const TRAP_NEAR = 4;
/** One point of courage: about its share of the blow that it brings. Full, it is worth more, because the next attack has it. */
const MORALE = 9;
const INSPIRED = 30;
/** Each piece out of a chest. Nobody dies for it, but it is worth more than a scratch. */
const LOOT = 25;
/** One movement point between a squad and the nearest enemy, for each round so far. */
const APPROACH = 2;
/** So many times as much where the others win by waiting. */
const PRESSED = 4;
/** Each point for the circle is worth so much more than the one before: the last one wins. */
const POINT = 500;
/** Percent of the harm that is about to come at the end of the round, for whoever can still get away from it. */
const ESCAPES = 40;
/** Percent of what a sleeper would do that the next noise wakes: either side can be the one that makes it. */
const DREADS = 50;
/** One point of health or shield of a captain, or of whoever is escorted, on top of what it is worth anyway. */
const CAPTAIN = 15;
/** Could rout one of them with its next turn. */
const THREAT_CAPTAIN = 400;
/** To have more squads in it now. Less than a point: the round is not over yet. */
const HOLDS = 300;
/** One circle of several. */
const CIRCLE = 80;

/**
 * Not the exact opposite for the other side: only the own way to the enemy counts. If both did, going there would
 * help the enemy as much, and nobody would ever start.
 */
export function rate(rules: Rules, distances: Distances, battle: BattleState, side: Side): number {
  if (battle.winner) return battle.winner === side ? VICTORY - battle.round : battle.round - VICTORY;
  const standing = battle.squads.filter(isStanding);
  const circles = circlesOf(battle);
  const wanted = wantedBy(battle, circles, side);
  let rating = (battle.goal ? chances(battle, circles, side) : 0) + errand(rules, distances, battle, side);
  const patience = isPressed(battle, side) ? PRESSED : 1;
  rating += LOOT * (piecesOf(battle.spoils[side]) - piecesOf(battle.spoils[otherSide(side)]));
  rating += courageOf(rules, battle, side) - courageOf(rules, battle, otherSide(side));
  const harms = new Map(
    strikesAt(battle, battle.round).map((hex) => [hexKey(hex), battle.strikes?.harm ?? 0]),
  );
  const changing = [...turningAt(rules, battle, battle.round), ...growingAt(rules, battle, battle.round)];
  for (const { hex, harm } of changing) harms.set(hexKey(hex), harm + (harms.get(hexKey(hex)) ?? 0));
  for (const { way, harm } of raysOf(rules, battle))
    for (const hex of way) harms.set(hexKey(hex), harm + (harms.get(hexKey(hex)) ?? 0));
  const gust = gustAt(battle, battle.round);
  const bombs = burningDown(rules, battle);
  const feared = perils(rules, battle, speedOf);
  // Whoever has had their turn is somewhere else before the next one
  const landed = landings(rules, battle);
  for (const squad of standing) {
    const { threat, way: toEnemy } = outlook(rules, distances, battle, standing, squad);
    const way =
      (battle.goal && squad.side === side ? toCircle(wanted, squad) : toEnemy) -
      nearer(standing, squad, landed?.get(hexKey(squad.hex)));
    const value =
      worth(rules, distances, battle, squad) +
      threat -
      announced(squad, Math.max(tossHarm(rules, battle, squad, speedOf), feared.get(squad.id) ?? 0)) -
      announced(
        squad,
        (harms.get(hexKey(squad.hex)) ?? 0) +
          blownBy(gust, squad) +
          aimedAt(squad) +
          blownUp(squad) +
          biteHarm(rules, battle, squad) +
          Math.floor((breathHarm(rules, battle, squad) * DREADS) / 100),
      ) -
      sinking(squad) +
      (isVital(battle, squad) ? CAPTAIN * (squad.health + squad.shield) : 0);
    // Patience ends: otherwise two careful sides could wait for each other forever
    if (squad.side === side)
      rating += value - (hasTime(battle, squad.id, side) ? 0 : way * APPROACH * patience * battle.round);
    else rating -= value;
  }
  /** Whoever counts for the whole battle is not risked for anything. */
  function sinking(squad: Squad): number {
    if (squad.sunk === 0) return 0;
    const { health, shield, unit } = squad;
    const whole =
      HEALTH * (health + shield) +
      PRESENCE +
      PRESENCE_ATTACK * distances.profile(unit).attack +
      (isVital(battle, squad) ? CAPTAIN * (health + shield) : 0);
    return Math.floor((whole * sinkingAway(rules, battle, standing, squad, speedOf)) / 100);
  }
  function speedOf(unit: string): number {
    return distances.profile(unit).speed;
  }
  function aimedAt(squad: Squad): number {
    return battle.omens.length > 0 ? omenHarm(rules, battle, squad) : 0;
  }
  function blownUp(squad: Squad): number {
    const near = bombs.filter(({ hex, radius }) => distance(hex, squad.hex) <= radius);
    return Math.max(0, ...near.map(({ attack }) => blastHarm(rules, battle, squad, attack)));
  }
  function blownBy(to: number | null, squad: Squad): number {
    return to === null || holdsOut(rules, squad) ? 0 : gustHarm(rules, battle, squad.hex, to);
  }
  // Or nobody would dare to rout the last one here, because others come then
  for (const squad of battle.reserves?.squads ?? [])
    rating += (squad.side === side ? 1 : -1) * worth(rules, distances, battle, squad);
  for (const [key, trap] of Object.entries(battle.traps)) {
    const hex = battle.board[key as HexKey]?.hex;
    const near = ({ side: of, hex: at }: Squad) => of !== trap.side && hex && distance(at, hex) <= TRAP_NEAR;
    if (standing.some(near)) rating += (trap.side === side ? TRAP : -TRAP) * trap.harm;
  }
  return rating;
}

/** What the end of the round would take. As if it were lost already for whoever has had their turn. */
function announced({ health, shield, acted, stun }: Squad, coming: number): number {
  const harm = Math.min(coming, health + shield);
  if (harm === 0) return 0;
  const loss = harm * HEALTH + (harm >= health + shield ? PRESENCE : 0);
  return acted || stun === "coming" ? loss : Math.floor((loss * ESCAPES) / 100);
}

const piecesOf = (loot: BattleState["spoils"][Side]): number =>
  Object.values(loot).reduce((sum, amount) => sum + amount, 0);

function courageOf(rules: Rules, battle: BattleState, side: Side): number {
  const morale = moraleOf(rules, battle, side);
  return morale ? MORALE * morale.points + (morale.points >= morale.full ? INSPIRED : 0) : 0;
}

/** What the points so far are worth, and that somebody is about to get the next one. */
function chances(battle: BattleState, circles: readonly Circle[], side: Side): number {
  const other = otherSide(side);
  const worthOf = (points: number) => (POINT * points * (points + 1)) / 2;
  const { [side]: own = 0, [other]: theirs = 0 } = battle.goal?.points ?? {};
  const more = balanceOf(circles);
  const holder = leaderOf(more);
  const holds = (points: number) => HOLDS * (points + 1);
  return (
    worthOf(own) -
    worthOf(theirs) +
    (holder === side ? holds(own) : holder === other ? -holds(theirs) : 0) +
    // With several circles each of them is a step towards the point
    (circles.length > 1 ? CIRCLE * (side === "attacker" ? more : -more) : 0)
  );
}

type Wanted = { readonly fields: readonly Hex[]; readonly wanted: boolean };

const known = new WeakMap<ReadonlySet<HexKey>, readonly Hex[]>();
function fieldsOf({ board }: BattleState, hexes: ReadonlySet<HexKey>): readonly Hex[] {
  const fields = known.get(hexes) ?? [...hexes].flatMap((key) => board[key]?.hex ?? []);
  known.set(hexes, fields);
  return fields;
}

/** Whoever holds a circle already need not send anybody else there. */
function wantedBy(battle: BattleState, circles: readonly Circle[], side: Side): readonly Wanted[] {
  const sign = side === "attacker" ? 1 : -1;
  return circles.map(({ hexes, lead }) => ({
    fields: fieldsOf(battle, hexes),
    wanted: lead * sign <= 0,
  }));
}

function toCircle(circles: readonly Wanted[], { hex }: Squad): number {
  let [nearest, any] = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
  for (const { fields, wanted } of circles) {
    let way = Number.POSITIVE_INFINITY;
    for (const field of fields) way = Math.min(way, distance(field, hex));
    any = Math.min(any, way);
    // Whoever is in one helps to hold it
    if (wanted || way === 0) nearest = Math.min(nearest, way);
  }
  return Number.isFinite(nearest) ? nearest : any;
}

function worth(rules: Rules, distances: Distances, battle: BattleState, squad: Squad): number {
  const { attack, charge } = distances.profile(squad.unit);
  const field = battle.board[hexKey(squad.hex)];
  const cover = field ? (terrainDef(rules, field.terrain).cover ?? 0) : 0;
  const poison = (squad.poison ? squad.poison.damage * squad.poison.turns : 0) + SWARM_TURNS * squad.swarm;
  return (
    HEALTH * (squad.health - Math.min(squad.health, poison)) +
    Math.max(1, SHIELD - Math.floor(battle.round / SHIELD_ROUNDS)) * (squad.shield + WARD * squad.ward) +
    Math.floor((FORCE * attack * promised(squad, charge)) / 100) +
    armed(squad) +
    PRESENCE +
    (PRESENCE_ATTACK - (squad.stun === "coming" ? STUNNED : 0)) * attack +
    POWER * squad.power -
    RELOAD * squad.reload.reduce((sum, turns) => sum + turns, 0) +
    HEIGHT * heightAt(battle, squad.hex) +
    Math.floor(
      (attack * (rallyAt(rules, battle, squad.hex) + servedAt(rules, battle, squad.hex, squad.side))) / RALLY,
    ) +
    Math.floor(cover / COVER)
  );
}

/** The attacks with a weapon that burns or freezes. Whoever is far away may not get to all of them. */
function armed({ weapon }: Squad): number {
  if (!weapon) return 0;
  return weapon.attacks * (weapon.harm > 0 ? FORCE * weapon.harm : CHILLED);
}

/** Percent on top of its next attack. What it has gathered so far counts in part. */
function promised(squad: Squad, charge: Profile["charge"]): number {
  return squad.boost + (charge ? Math.floor((charge.percent * squad.charge) / charge.turns) : 0);
}

/** What the squad could do with its next turn, and how far it is from the nearest enemy it could hit. */
function outlook(
  rules: Rules,
  distances: Distances,
  battle: BattleState,
  standing: readonly Squad[],
  squad: Squad,
): { threat: number; way: number } {
  const {
    attack: usual,
    speed: usually,
    charge,
    drains,
    fervour,
    preys,
    full,
  } = distances.profile(squad.unit);
  const missing = full - squad.health;
  const gathered = charge && squad.charge >= charge.turns ? charge.percent : 0;
  const force = squad.boost + gathered + (fervour ? fervourOf(rules, battle, squad) : 0);
  const forced = (percent: number) => (percent > 0 ? Math.floor((usual * (100 + percent)) / 100) : usual);
  const attack = forced(force);
  const wayTo = distances.on(battle, squad.side)(squad.unit);
  const from = distances.numberOf(squad.hex);
  const idle = squad.stun === "coming";
  const speed = squad.sunk > 0 ? paceOf(rules, battle, squad) : usually;
  // Whoever is escorted, or carries what the battle is about, is the only one whom it helps to catch
  const { task } = battle;
  const hunted =
    (task?.kind === "escort" || (task?.kind === "fetch" && task.bearer !== null)) && task.side !== squad.side;
  let threat = 0;
  let way = Number.MAX_SAFE_INTEGER;
  for (const target of standing) {
    if (target.side === squad.side) continue;
    const cost = wayTo(from, distances.numberOf(target.hex));
    if (!hunted || isVital(battle, target) || isBearer(battle, target)) way = Math.min(way, cost);
    if (idle || cost > speed || target.ward > 0 || goatFor(rules, battle, target.hex)) continue;
    const left = target.health + target.shield;
    // Asked only for the few to whom it matters: it looks at everybody
    const hard = preys > 0 && isAlone(battle, target) ? forced(force + preys) : attack;
    const damage = Math.max(1, hard - distances.profile(target.unit).armour) + burnsWith(squad);
    const rout = isVital(battle, target) ? THREAT_CAPTAIN : THREAT_ROUT;
    // Whoever drains gets something back as well: worth staying close to somebody
    const back =
      drains > 0 ? Math.min(missing, Math.ceil((Math.min(damage, target.health) * drains) / 100)) : 0;
    threat = Math.max(threat, THREAT * (Math.min(damage, left) + back) + (damage >= left ? rout : 0));
  }
  return { threat, way };
}
