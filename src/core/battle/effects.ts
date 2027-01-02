// What happens to the health of a squad outside of the attack formula: losing it, shields, poison (GAME_DESIGN §6).

import type { PoisonDef } from "../../story/types.ts";
import type { BattleEvent } from "../commands.ts";
import { type Hex, hexKey } from "../hex.ts";
import { type Rules, terrainDef, unitDef } from "../rules.ts";
import { rageOf } from "./closing.ts";
import { cleared } from "./fire.ts";
import { gathered } from "./force.ts";
import { grantAt, granted } from "./grant.ts";
import { soothedAt } from "./rally.ts";
import { type BattleState, changeSquad, findSquad, isStanding, type Squad, type SquadId } from "./state.ts";

export type Loss = { readonly damage: number; readonly absorbed: number; readonly health: number };

/** Takes health from a squad, its shield first. The caller reports the loss. */
export function hurt(battle: BattleState, id: SquadId, amount: number): { battle: BattleState; loss: Loss } {
  const squad = findSquad(battle, id);
  if (!squad) throw new Error(`Unknown squad "${id}"`);
  const absorbed = Math.min(squad.shield, amount);
  const damage = amount - absorbed;
  const health = Math.max(0, squad.health - damage);
  return {
    battle: changeSquad(battle, id, { health, shield: squad.shield - absorbed }),
    loss: { damage, absorbed, health },
  };
}

/** The same for an attack or a blast: whoever wards off hits loses nothing by it. */
export function struck(
  battle: BattleState,
  id: SquadId,
  amount: number,
): { battle: BattleState; loss: Loss & { readonly warded?: true } } {
  const squad = findSquad(battle, id);
  if (!squad?.ward) return hurt(battle, id, amount);
  return {
    battle: changeSquad(battle, id, { ward: squad.ward - 1 }),
    loss: { damage: 0, absorbed: 0, health: squad.health, warded: true },
  };
}

export function routed(health: number, squad: SquadId): BattleEvent[] {
  return health === 0 ? [{ type: "squadRouted", squad }] : [];
}

/** Poisons do not add up: the higher damage and the longer duration count. Null if nothing changes. */
export function poisoned(
  battle: BattleState,
  by: SquadId,
  { id, poison }: Squad,
  { amount, turns: long }: PoisonDef,
): Step | null {
  const old = poison ?? { damage: 0, turns: 0 };
  const damage = Math.max(old.damage, amount);
  const turns = Math.max(old.turns, long);
  if (damage === old.damage && turns === old.turns) return null;
  return {
    battle: changeSquad(battle, id, { poison: { damage, turns } }),
    events: [{ type: "squadPoisoned", squad: by, target: id, damage, turns }],
  };
}

/** Whether something in motion does not come to rest here by itself. */
export function isSlippery(rules: Rules, { board }: BattleState, hex: Hex): boolean {
  const field = board[hexKey(hex)];
  return field !== undefined && terrainDef(rules, field.terrain).slippery === true;
}

/** Health that it costs to come to rest on this hex. `unit`: who does, because fire does not hurt everybody. */
export function harmAt(rules: Rules, battle: BattleState, hex: Hex, unit?: string): number {
  const field = battle.board[hexKey(hex)];
  const usual = field ? (terrainDef(rules, field.terrain).harm ?? 0) : 0;
  // What closes in gets worse, so that nobody can just stand in it and wait for the other side
  const rage = field?.terrain === battle.closing?.to ? rageOf(battle, battle.round) : 0;
  const ground = Math.floor((usual * (100 + rage)) / 100);
  if (unit !== undefined && isFireproof(rules, unit)) return ground;
  return Math.max(ground, battle.fires[hexKey(hex)]?.harm ?? 0);
}

export function isFireproof(rules: Rules, unit: string): boolean {
  const { fireproof, firewalks } = unitDef(rules, unit);
  return Boolean(fireproof || firewalks);
}

/**
 * What the burning hexes on a way do to a squad that walks it. Not the first one, where it has stood already, nor the last one, where it may
 * yet go on fighting: that one counts when its turn ends. `walked` is shorter if it does not get through.
 */
export function scorched(
  rules: Rules,
  battle: BattleState,
  { id, unit, health, shield }: Squad,
  way: readonly Hex[],
): Step & { readonly walked: readonly Hex[] } {
  let harm = 0;
  let walked = way;
  if (!isFireproof(rules, unit)) {
    for (const [index, hex] of way.slice(0, -1).entries()) {
      harm += index === 0 ? 0 : (battle.fires[hexKey(hex)]?.harm ?? 0);
      if (harm < health + shield) continue;
      walked = way.slice(0, index + 1);
      break;
    }
  }
  if (harm === 0) return { battle, events: [], walked };
  const hit = hurt(battle, id, harm);
  const burnt: BattleEvent = { type: "squadHarmed", squad: id, terrain: null, ...hit.loss };
  return { battle: hit.battle, events: [burnt, ...routed(hit.loss.health, id)], walked };
}

type Step = { battle: BattleState; events: BattleEvent[] };

/** What the ground does to a squad that comes to rest on it, and what the squad does to the ground. */
export function hurtByGround(rules: Rules, before: BattleState, id: SquadId): Step {
  const harmed = harmedByGround(rules, before, id);
  const given = giveWay(rules, harmed.battle, id);
  return { battle: given.battle, events: [...harmed.events, ...given.events] };
}

/** Whether whoever comes to rest on this hex falls. */
export function dropsAt(rules: Rules, { board }: BattleState, hex: Hex): boolean {
  const field = board[hexKey(hex)];
  const below = field && terrainDef(rules, field.terrain).gives;
  return below !== undefined && terrainDef(rules, below).chasm === true;
}

/** Ground that does not hold for long (GAME_DESIGN §6). */
function giveWay(rules: Rules, battle: BattleState, id: SquadId): Step {
  const squad = findSquad(battle, id);
  return squad && isStanding(squad) ? giveWayAt(rules, battle, squad.hex, id) : { battle, events: [] };
}

/** The same without anybody who steps on it, as when a blast shakes it. Whoever or whatever is on it goes down with it. */
export function giveWayAt(rules: Rules, battle: BattleState, at: Hex, by: SquadId | null): Step {
  const key = hexKey(at);
  const field = battle.board[key];
  const to = field && terrainDef(rules, field.terrain).gives;
  if (!field || to === undefined) return { battle, events: [] };
  const { hex, terrain: from } = field;
  const after = { ...battle, board: { ...battle.board, [key]: { ...field, terrain: to } } };
  const gave: BattleEvent = { type: "groundGave", squad: by, hex, from, to };
  if (!terrainDef(rules, to).chasm) return { battle: after, events: [gave] };
  const { [key]: obstacle, ...obstacles } = battle.obstacles;
  const deep = { ...cleared(after, hex), obstacles };
  const lost: BattleEvent[] = obstacle === undefined ? [] : [{ type: "obstacleBroken", obstacle, hex }];
  const squad = battle.squads.find((one) => isStanding(one) && hexKey(one.hex) === key);
  if (!squad) return { battle: deep, events: [gave, ...lost] };
  const { id } = squad;
  const loss = { damage: squad.health, absorbed: squad.shield, health: 0 };
  return {
    battle: changeSquad(deep, id, { health: 0, shield: 0 }),
    events: [gave, { type: "squadFell", squad: id, deep: true, ...loss }, ...routed(0, id)],
  };
}

function harmedByGround(rules: Rules, battle: BattleState, id: SquadId): Step {
  const squad = findSquad(battle, id);
  const field = squad && squad.health > 0 ? battle.board[hexKey(squad.hex)] : undefined;
  const harm = squad ? harmAt(rules, battle, squad.hex, squad.unit) : 0;
  if (!field || harm === 0) return { battle, events: [] };
  const hit = hurt(battle, id, harm);
  const terrain = battle.fires[hexKey(field.hex)]?.harm === harm ? null : field.terrain;
  return {
    battle: hit.battle,
    events: [{ type: "squadHarmed", squad: id, terrain, ...hit.loss }, ...routed(hit.loss.health, id)],
  };
}

/** Health that a squad gets back if it ends its turn on this hex, from what stands beside it and from the ground. */
export const mendAt = (rules: Rules, battle: BattleState, hex: Hex, squad: Squad): number => {
  const [beside, below] = mendsAt(rules, battle, hex, squad);
  return beside + below;
};

/** The ground only makes up for what is still missing then: otherwise a spring would be spent for nothing. */
function mendsAt(
  rules: Rules,
  battle: BattleState,
  hex: Hex,
  { unit, health }: Squad,
): readonly [beside: number, below: number] {
  const field = battle.board[hexKey(hex)];
  if (!field || harmAt(rules, battle, hex, unit) > 0) return [0, 0];
  const missing = unitDef(rules, unit).health - health;
  const beside = Math.min(soothedAt(rules, battle, hex), missing);
  return [beside, Math.min(terrainDef(rules, field.terrain).mends?.amount ?? 0, missing - beside)];
}

/** What the ground does to a squad that ends its turn on it: only whoever has the time to rest is healed. */
export function restOnGround(rules: Rules, before: BattleState, id: SquadId): Step {
  const resting = findSquad(before, id);
  if (!resting || !isStanding(resting)) return { battle: before, events: [] };
  const [beside, below] = mendsAt(rules, before, resting.hex, resting);
  const rested = mended(before, resting, beside);
  const then = restBelow(rules, rested.battle, { ...resting, health: resting.health + beside }, below);
  return { battle: then.battle, events: [...rested.events, ...then.events] };
}

function mended(battle: BattleState, { id, health: before }: Squad, amount: number): Step {
  if (amount <= 0) return { battle, events: [] };
  const health = before + amount;
  return {
    battle: changeSquad(battle, id, { health }),
    events: [{ type: "squadHealed", squad: id, target: id, amount, health }],
  };
}

/** `amount`: what the ground heals. That uses it up, as a gift does. */
function restBelow(rules: Rules, battle: BattleState, squad: Squad, amount: number): Step {
  const { id } = squad;
  const gift =
    harmAt(rules, battle, squad.hex, squad.unit) > 0 ? null : grantAt(rules, battle, squad.hex, squad);
  if (amount <= 0 && !gift) return hurtByGround(rules, battle, id);
  const key = hexKey(squad.hex);
  const field = battle.board[key];
  const { mends, grants } = field ? terrainDef(rules, field.terrain) : {};
  const to = gift ? grants?.to : mends?.to;
  if (!field || to === undefined) return { battle, events: [] };
  const { hex, terrain: from } = field;
  const given = gift && granted(battle, squad, gift);
  const helped = given ? { battle: given.battle, events: [given.event] } : mended(battle, squad, amount);
  return {
    battle: { ...helped.battle, board: { ...battle.board, [key]: { ...field, terrain: to } } },
    events: [...helped.events, { type: "terrainChanged", squad: id, hex, from, to }],
  };
}

/**
 * A turn of the squad begins: abilities reload, force gathers, then poison works, past armour and shield. It can rout the squad.
 * After waiting it is still the same turn, so nothing of that happens again.
 */
export function startTurn(
  rules: Rules,
  battle: BattleState,
  id: SquadId,
): { battle: BattleState; events: BattleEvent[] } {
  const events: BattleEvent[] = [{ type: "turnStarted", squad: id }];
  const squad = findSquad(battle, id);
  if (squad?.waited) return { battle: { ...battle, active: id }, events };
  const reload = squad?.reload.map((turns) => Math.max(0, turns - 1)) ?? [];
  const charge = squad ? gathered(rules, squad) : 0;
  // Somebody can be stunned again only once a turn has begun that they can use
  const stun = squad?.stun === "coming" ? squad.stun : null;
  const change = { reload, charge, stun, defending: false };
  const after: BattleState = { ...changeSquad(battle, id, change), active: id };
  if (!squad?.poison) return { battle: after, events };

  const { damage, turns } = squad.poison;
  const health = Math.max(0, squad.health - damage);
  const poison = turns > 1 ? { damage, turns: turns - 1 } : null;
  events.push({ type: "poisonHurt", squad: id, damage, health }, ...routed(health, id));
  return { battle: changeSquad(after, id, { health, poison }), events };
}
