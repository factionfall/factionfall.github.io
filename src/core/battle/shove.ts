// Moving somebody who did not ask for it (GAME_DESIGN §6): how far, what stops it, and what waits at the end.
import type { AbilityDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { CLIFF } from "../ground.ts";
import { distance, type Hex, hexKey, line, sameHex } from "../hex.ts";
import type { Field } from "../map.ts";
import { moveCostOf, obstacleDef, type Rules, terrainDef } from "../rules.ts";
import { hurt, hurtByGround, isSlippery, routed } from "./effects.ts";
import { arrive, farEnd } from "./gate.ts";
import { loose } from "./hive.ts";
import {
  type BattleState,
  changeSquad,
  heightAt,
  isBarred,
  isStanding,
  type Squad,
  type SquadId,
} from "./state.ts";
import { isTrapped } from "./trap.ts";

/** Health lost per level of a fall. */
const FALL_DAMAGE = 3;
/** Longer than any board: how far somebody can slide at most. */
export const SLIDE = 40;

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
export type Shove = Extract<AbilityDef, { use: "pull" | "push" }>;

/** Along the line between the two. */
export function shove(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  target: Squad,
  ability: Shove,
): Step | RuleError {
  const pushed = moveAlong(
    rules,
    before,
    target,
    shoveLine(squad.hex, target.hex, ability),
    ability.distance,
  );
  if (!pushed) return "noEffect";
  const { battle, path, events } = pushed;
  if (path.length === 1)
    return {
      battle,
      events: events.map((event) =>
        event.type === "squadCrashed" || event.type === "squadBounced" ? { ...event, by: squad.id } : event,
      ),
    };
  return { battle, events: [{ type: "squadShoved", squad: squad.id, target: target.id, path }, ...events] };
}

/** The hexes the target would pass, nearest first, also those that only a slide leads to. */
function shoveLine(from: Hex, target: Hex, ability: Shove): Hex[] {
  return ability.use === "pull" ? line(target, from).slice(1) : wayFrom(from, target, ability.distance);
}

/** Straight on, away from `from`. */
export function wayFrom(from: Hex, target: Hex, force: number): Hex[] {
  // Extended by whole multiples, so that the line passes exactly through the target
  const factor = 1 + force + SLIDE;
  const end = { q: from.q + (target.q - from.q) * factor, r: from.r + (target.r - from.r) * factor };
  const start = distance(from, target) + 1;
  return line(from, end).slice(start, start + force + SLIDE);
}

/**
 * Until its force is spent or something is in the way. A fall, a trap or a gate ends it. `path` begins where the target
 * stood, `events` are what comes after the way itself. Null: nothing happens at all.
 */
export function moveAlong(
  rules: Rules,
  before: BattleState,
  target: Squad,
  way: readonly Hex[],
  force: number,
): (Step & { readonly path: readonly Hex[] }) | null {
  const path: Hex[] = [target.hex];
  let at = target.hex;
  let drop = 0;
  let struck: Hex | null = null;
  for (const next of way) {
    // Its force is spent: from here on only ice carries further
    if (path.length > force && !isSlippery(rules, before, at)) break;
    const field = before.board[hexKey(next)];
    if (!field) break;
    if (before.obstacles[hexKey(next)]) {
      struck = next;
      break;
    }
    if (moveCostOf(rules, target.unit, field.terrain) === null) {
      if (!terrainDef(rules, field.terrain).chasm) break;
      path.push(next);
      return { ...plunge(before, target, next), path };
    }
    if (isBarred(before, target.side, hexKey(next))) break;
    if (before.squads.some((other) => isStanding(other) && sameHex(other.hex, next))) break;
    const climb = field.height - heightAt(before, at);
    if (climb >= CLIFF) break;
    path.push(next);
    at = next;
    if (climb <= -CLIFF) {
      drop = -climb;
      break;
    }
    if (isTrapped(before, target.side, hexKey(next)) || farEnd(rules, before, next)) break;
  }
  const crashed = struck ? crash(rules, changeSquad(before, target.id, { hex: at }), target, struck) : null;
  const thrown = struck && throwBack(rules, before, target, at, struck);
  if (path.length === 1 && !thrown) return crashed && { ...crashed, path };

  const events: BattleEvent[] = [...(crashed?.events ?? [])];
  if (thrown) {
    events.push(thrown);
    if (thrown.lost) {
      const lost = plunge(before, target, thrown.to);
      return { battle: lost.battle, events: [...events, ...lost.events], path };
    }
    const depth = heightAt(before, at) - heightAt(before, thrown.to);
    drop = depth >= CLIFF ? depth : 0;
    at = thrown.to;
  }
  const battle = changeSquad(crashed?.battle ?? before, target.id, { hex: at });
  const settled = landed(rules, battle, target.id, drop);
  return { path, battle: settled.battle, events: [...events, ...settled.events] };
}

/** What waits where somebody has been moved to: the fall over `drop` levels, a trap, a gate or a seesaw (`tosses`), and the ground. */
export function landed(rules: Rules, battle: BattleState, id: SquadId, drop: number, tosses = true): Step {
  const events: BattleEvent[] = [];
  const fall = drop > 0 ? hurt(battle, id, drop * FALL_DAMAGE) : null;
  if (fall) {
    events.push({ type: "squadFell", squad: id, deep: false, ...fall.loss }, ...routed(fall.loss.health, id));
  }
  const caught = arrive(rules, fall?.battle ?? battle, id, tosses);
  const after = hurtByGround(rules, caught.battle, id);
  return { battle: after.battle, events: [...events, ...caught.events, ...after.events] };
}

/** Against something that hurts, or that breaks. Null: it only stops. */
function crash(rules: Rules, battle: BattleState, target: Squad, hex: Hex): Step | null {
  const obstacle = battle.obstacles[hexKey(hex)];
  const { crash: harm, swarms } = obstacle === undefined ? {} : obstacleDef(rules, obstacle);
  if (obstacle !== undefined && swarms) {
    const { [hexKey(hex)]: _, ...obstacles } = battle.obstacles;
    const after = loose({ ...battle, obstacles }, hex, swarms);
    return { battle: after.battle, events: [{ type: "obstacleBroken", obstacle, hex }, ...after.events] };
  }
  if (obstacle === undefined || !harm) return null;
  const hit = hurt(battle, target.id, harm);
  return {
    battle: hit.battle,
    events: [
      { type: "squadCrashed", squad: target.id, by: null, obstacle, hex, ...hit.loss },
      ...routed(hit.loss.health, target.id),
    ],
  };
}

/** Through the air, away from `struck`, as far as it throws or else as near to that as there is room. Null: it does not, or nowhere. */
function throwBack(
  rules: Rules,
  before: BattleState,
  target: Squad,
  from: Hex,
  struck: Hex,
): Extract<BattleEvent, { type: "squadBounced" }> | null {
  const obstacle = before.obstacles[hexKey(struck)];
  const far = obstacle === undefined ? 0 : (obstacleDef(rules, obstacle).bounces ?? 0);
  const [q, r] = [from.q - struck.q, from.r - struck.r];
  for (let steps = far; obstacle !== undefined && steps > 0; steps--) {
    const to = { q: from.q + q * steps, r: from.r + r * steps };
    const field = before.board[hexKey(to)];
    if (!field || !canLand(rules, before, target, from, field)) continue;
    const lost = moveCostOf(rules, target.unit, field.terrain) === null;
    return { type: "squadBounced", squad: target.id, by: null, obstacle, hex: struck, from, to, lost };
  }
  return null;
}

export function canLand(rules: Rules, battle: BattleState, target: Squad, from: Hex, field: Field): boolean {
  const { hex: to } = field;
  if (battle.obstacles[hexKey(to)] || isBarred(battle, target.side, hexKey(to))) return false;
  if (moveCostOf(rules, target.unit, field.terrain) === null && !terrainDef(rules, field.terrain).chasm)
    return false;
  if (field.height - heightAt(battle, from) >= CLIFF) return false;
  return !battle.squads.some(
    (other) => other.id !== target.id && isStanding(other) && sameHex(other.hex, to),
  );
}

/** Over the edge: neither health nor shield help. */
export function plunge(before: BattleState, target: Squad, hex: Hex): Step {
  const loss = { damage: target.health, absorbed: target.shield, health: 0 };
  return {
    battle: changeSquad(before, target.id, { hex, health: 0, shield: 0 }),
    events: [{ type: "squadFell", squad: target.id, deep: true, ...loss }, ...routed(0, target.id)],
  };
}
