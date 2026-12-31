// Attack, damage and counterattack (GAME_DESIGN §6). `damageOf` is the formula, luck comes on top (luck.ts).
import type { BattleEvent } from "../commands.ts";
import { distance, type Hex, hexKey, line } from "../hex.ts";
import { obstacleDef, type Rules, terrainDef, unitDef } from "../rules.ts";
import { rageOf } from "./closing.ts";
import { routed, struck } from "./effects.ts";
import { forceOf, spent } from "./force.ts";
import { type Luck, withLuck } from "./luck.ts";
import { fierceAt, ownModifiers } from "./might.ts";
import { sightAt } from "./mist.ts";
import { calmed, isInspired } from "./morale.ts";
import { preyOn, rob, runOff } from "./snatch.ts";
import { goatFor, spare } from "./spare.ts";
import { type BattleState, changeSquad, findSquad, heightAt, isStanding, type Squad } from "./state.ts";
import { burnsWith, sheathed } from "./weapon.ts";

/** Percent. */
export const FLANKING = 25;
export const HIGH_GROUND = 15;
/** Hexes further from above, for whoever does not need to stand beside the target anyway. */
export const HIGH_RANGE = 1;
export const DEFENDING = -25;

/** How far an attack of the unit goes from one height to another. */
export const rangeFrom = (range: number, from: number, to: number): number =>
  range > 1 && from > to ? range + HIGH_RANGE : range;

/** Whether an attack from where the squad stands goes as far as `hex`. */
export function shootsTo(rules: Rules, battle: BattleState, squad: Squad, hex: Hex): boolean {
  const range = rangeFrom(
    unitDef(rules, squad.unit).range,
    heightAt(battle, squad.hex),
    heightAt(battle, hex),
  );
  return distance(squad.hex, hex) <= Math.min(range, sightAt(battle, squad.hex));
}

export const canReach = (rules: Rules, battle: BattleState, squad: Squad, target: Squad): boolean =>
  shootsTo(rules, battle, squad, target.hex);

export function attackTargets(rules: Rules, battle: BattleState, squad: Squad): Squad[] {
  return battle.squads.filter(
    (other) => other.side !== squad.side && isStanding(other) && canReach(rules, battle, squad, other),
  );
}

export function damageOf(rules: Rules, battle: BattleState, squad: Squad, target: Squad): number {
  const { attack } = unitDef(rules, squad.unit);
  let position = preyOn(rules, battle, squad, target);
  if (isFlanking(battle, squad, target)) position += FLANKING;
  if (distance(squad.hex, target.hex) > 1)
    position -= coverOf(rules, battle, target) + shelterOf(rules, battle, squad, target);
  return damageWith(rules, battle, squad, target, attack, position);
}

/** Comes from above, also on a neighbour: cover always counts, flanking never. */
export function blastDamageOf(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  target: Squad,
  attack: number,
): number {
  return damageWith(rules, battle, squad, target, attack, -coverOf(rules, battle, target));
}

/** From something that went off by itself: neither who set it off nor where they stand matters. */
export function burstDamageOf(rules: Rules, battle: BattleState, target: Squad, attack: number): number {
  const base = Math.max(1, attack - unitDef(rules, target.unit).armour);
  const position = fierceAt(rules, battle, target.hex) - coverOf(rules, battle, target);
  const modifiers = position + (target.defending ? DEFENDING : 0);
  return Math.max(1, Math.floor((base * (100 + modifiers)) / 100));
}

/** Modifiers are percentages and are added together, then rounded down once. */
function damageWith(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  target: Squad,
  attack: number,
  position: number,
): number {
  const base = Math.max(1, attack - unitDef(rules, target.unit).armour);
  let modifiers = position + ownModifiers(rules, battle, squad) + fierceAt(rules, battle, target.hex);
  if (heightAt(battle, squad.hex) > heightAt(battle, target.hex)) modifiers += HIGH_GROUND;
  if (target.defending) modifiers += DEFENDING;
  return Math.max(1, Math.floor((base * (100 + modifiers)) / 100));
}

/** Another own squad also stands next to the target, but not next to the attacker. */
function isFlanking(battle: BattleState, squad: Squad, target: Squad): boolean {
  if (distance(squad.hex, target.hex) > 1) return false;
  return battle.squads.some(
    (other) =>
      other.side === squad.side &&
      isStanding(other) &&
      distance(other.hex, target.hex) === 1 &&
      distance(other.hex, squad.hex) > 1,
  );
}

function coverOf(rules: Rules, battle: BattleState, squad: Squad): number {
  const field = battle.board[hexKey(squad.hex)];
  return field ? (terrainDef(rules, field.terrain).cover ?? 0) : 0;
}

/** What stands right in front of the target, on the line to the attacker. Only for attacks at a distance. */
function shelterOf(rules: Rules, battle: BattleState, squad: Squad, target: Squad): number {
  const front = line(target.hex, squad.hex)[1];
  const obstacle = front && battle.obstacles[hexKey(front)];
  return obstacle ? (obstacleDef(rules, obstacle).shelter ?? 0) : 0;
}

/** The strike, a second one if the side has the courage for it, and the answer of a target that stands next to the attacker and still can. */
export function strike(
  rules: Rules,
  battle: BattleState,
  one: Squad,
  aim: Squad,
  luck: Luck,
): { battle: BattleState; events: BattleEvent[] } {
  const robbed = rob(rules, battle, one, aim);
  const [squad, target] = robbed
    ? [findSquad(robbed.battle, one.id) ?? one, findSquad(robbed.battle, aim.id) ?? aim]
    : [one, aim];
  const blow = hit(rules, robbed?.battle ?? battle, squad, target, luck, false);
  const blows = again(rules, { ...blow, battle: spent(rules, blow.battle, squad) }, squad, target, luck);
  const done = sheathed(blows.battle, squad, target.id);
  const off = runOff(rules, done, squad.id, target.id);
  const first = {
    battle: off?.battle ?? done,
    events: [...(robbed?.events ?? []), ...blows.events, ...(off?.events ?? [])],
  };
  const other = findSquad(first.battle, target.id) ?? target;
  // Whoever has run into a fire or a trap may be gone, and whoever has run or was butted away is out of reach
  const own = findSquad(first.battle, squad.id) ?? squad;
  if (!isStanding(other) || !isStanding(own) || other.countered || distance(own.hex, other.hex) > 1)
    return first;

  const answer = hit(rules, first.battle, other, own, luck, true);
  return {
    battle: changeSquad(answer.battle, target.id, { countered: true }),
    events: [...first.events, ...answer.events],
  };
}

type Blow = { battle: BattleState; events: BattleEvent[] };

/** Whoever has routed the target with the first blow keeps the courage for the next one. */
function again(rules: Rules, first: Blow, { id, side }: Squad, target: Squad, luck: Luck): Blow {
  const [own, other] = [findSquad(first.battle, id), findSquad(first.battle, target.id)];
  if (!own || !other || !isStanding(other) || !isInspired(rules, first.battle, side)) return first;
  if (!canReach(rules, first.battle, own, other)) return first;
  const second = hit(rules, calmed(first.battle, side), own, other, luck, false);
  const events = second.events.map((event) =>
    event.type === "squadHit" ? { ...event, again: true as const } : event,
  );
  return { battle: second.battle, events: [...first.events, ...events] };
}

function hit(rules: Rules, battle: BattleState, squad: Squad, target: Squad, luck: Luck, counter: boolean) {
  // Whoever wards it off needs nobody else for that
  const goat = target.ward > 0 ? null : goatFor(rules, battle, target.hex);
  if (goat) {
    const { battle: after, events } = spare(rules, battle, target, goat);
    const nothing = { damage: 0, absorbed: 0, health: target.health, spared: true } as const;
    const missed = { type: "squadHit", squad: squad.id, target: target.id, ...nothing, counter } as const;
    return { battle: after, events: [missed, ...events] };
  }
  // An answer comes too quickly for that
  const force = (counter ? 0 : forceOf(rules, squad)) + rageOf(battle, battle.round);
  const usual = Math.floor((damageOf(rules, battle, squad, target) * (100 + force)) / 100);
  const { battle: after, loss } = struck(
    battle,
    target.id,
    withLuck(battle, usual, luck, counter) + (counter ? 0 : burnsWith(squad)),
  );
  const events: BattleEvent[] = [
    { type: "squadHit", squad: squad.id, target: target.id, ...loss, counter },
    ...routed(loss.health, target.id),
  ];
  // The target may have been hurt since it was looked up
  const taken = (findSquad(battle, target.id)?.health ?? 0) - loss.health;
  const drunk = drink(rules, after, squad.id, taken);
  return drunk ? { battle: drunk.battle, events: [...events, ...drunk.events] } : { battle: after, events };
}

/** Whoever drains gets a part of what the hit has taken. Rounded up: no hit is for nothing. */
function drink(rules: Rules, battle: BattleState, id: string, taken: number) {
  const squad = findSquad(battle, id);
  if (!squad || taken <= 0) return null;
  const { drains = 0, health: full } = unitDef(rules, squad.unit);
  const amount = Math.min(Math.ceil((taken * drains) / 100), full - squad.health);
  if (amount <= 0) return null;
  const health = squad.health + amount;
  const event: BattleEvent = { type: "squadHealed", squad: id, target: id, amount, health };
  return { battle: changeSquad(battle, id, { health }), events: [event] };
}
