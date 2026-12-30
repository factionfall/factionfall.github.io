// Quicksand (GAME_DESIGN §6): whoever ends a turn in it sinks deeper. First they are slower, then they are stuck, and with the third
// turn they are lost, unless a friend beside them pulls them out. Firm ground below their feet, and all of it is over.
import type { BattleEvent, RuleError } from "../commands.ts";
import { CLIFF } from "../ground.ts";
import { distance, type Hex, hexKey, neighbours, sameHex } from "../hex.ts";
import { moveCostOf, type Rules, terrainDef, unitDef } from "../rules.ts";
import { harmAt, routed } from "./effects.ts";
import { landed } from "./shove.ts";
import {
  type BattleState,
  changeSquad,
  findSquad,
  heightAt,
  isBarred,
  isStanding,
  type Squad,
  type SquadId,
} from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/** Turns until somebody cannot walk any more, and until nothing is seen of them. */
export const STUCK = 2;
export const LOST = 3;

/** Movement points that it costs whoever has begun to sink there. Undefined: firm ground. */
export function sinksAt(rules: Rules, { board }: Pick<BattleState, "board">, hex: Hex): number | undefined {
  const field = board[hexKey(hex)];
  return field && terrainDef(rules, field.terrain).sinks;
}

/** Which turn in quicksand it would be if this one ended here. 0: firm ground. */
export const sinkingNow = (rules: Rules, battle: BattleState, { hex, sunk }: Squad): number =>
  sinksAt(rules, battle, hex) ? sunk + 1 : 0;

/** Its movement points where it is now. */
export function paceOf(rules: Rules, battle: Pick<BattleState, "board">, squad: Squad): number {
  const { speed } = unitDef(rules, squad.unit);
  if (squad.sunk === 0) return speed;
  return squad.sunk >= STUCK ? 0 : Math.max(1, speed - (sinksAt(rules, battle, squad.hex) ?? 0));
}

/** A turn of the squad has ended where it stands. */
export function sink(rules: Rules, battle: BattleState, id: SquadId): Step {
  const squad = findSquad(battle, id);
  if (!squad || !isStanding(squad) || !sinksAt(rules, battle, squad.hex)) return { battle, events: [] };
  const sunk = squad.sunk + 1;
  const event: BattleEvent = { type: "squadSank", squad: id, sunk, lost: sunk >= LOST };
  return { battle: afterSinking(battle, event), events: [event, ...(event.lost ? routed(0, id) : [])] };
}

/** Also for the display, which knows only the event. */
export const afterSinking = (
  battle: BattleState,
  { squad, sunk, lost }: Extract<BattleEvent, { type: "squadSank" }>,
): BattleState => changeSquad(battle, squad, { sunk, ...(lost && { health: 0, shield: 0 }) });

/** After whatever has happened: who has firm ground below their feet again. */
export function surface(rules: Rules, before: BattleState): Step {
  let battle = before;
  const events: BattleEvent[] = [];
  for (const { id, hex, sunk, health } of before.squads) {
    if (sunk === 0 || health === 0 || sinksAt(rules, before, hex)) continue;
    battle = changeSquad(battle, id, { sunk: 0 });
    events.push({ type: "squadSurfaced", squad: id });
  }
  return { battle, events };
}

/** Whether a way leads over firm ground. */
export const surfaces = (rules: Rules, battle: BattleState, squad: Squad, way: readonly Hex[]): boolean =>
  squad.sunk > 0 && way.some((hex) => !sinksAt(rules, battle, hex));

/** Friends that the squad can pull out, in the order of the squads. */
export const rescueTargets = (rules: Rules, battle: BattleState, squad: Squad): Squad[] =>
  battle.squads.filter((other) => typeof rescuePlace(rules, battle, squad, other) !== "string");

/** Where the target would be afterwards: on firm ground beside the squad, as near as possible, and rather not where it hurts. */
export function rescuePlace(rules: Rules, battle: BattleState, squad: Squad, target: Squad): Hex | RuleError {
  if (target.side !== squad.side || target.id === squad.id || !isStanding(target)) return "noTarget";
  if (target.sunk === 0) return "noEffect";
  if (distance(squad.hex, target.hex) !== 1) return "outOfRange";
  if (squad.sunk >= STUCK) return "stuck";
  const [place] = neighbours(squad.hex)
    .filter((hex) => {
      const field = battle.board[hexKey(hex)];
      return (
        field !== undefined &&
        moveCostOf(rules, target.unit, field.terrain) !== null &&
        !terrainDef(rules, field.terrain).sinks &&
        !battle.obstacles[hexKey(hex)] &&
        !isBarred(battle, target.side, hexKey(hex)) &&
        Math.abs(field.height - heightAt(battle, squad.hex)) < CLIFF &&
        !battle.squads.some((other) => isStanding(other) && sameHex(other.hex, hex))
      );
    })
    .map((hex) => ({
      hex,
      away: 2 * distance(hex, target.hex) + (harmAt(rules, battle, hex, target.unit) > 0 ? 1 : 0),
    }))
    .sort((a, b) => a.away - b.away);
  return place?.hex ?? "noRoom";
}

export function rescue(rules: Rules, before: BattleState, squad: Squad, target: Squad): Step | RuleError {
  const to = rescuePlace(rules, before, squad, target);
  if (typeof to === "string") return to;
  const event: BattleEvent = {
    type: "squadRescued",
    squad: squad.id,
    ...{ target: target.id, from: target.hex, to },
  };
  const after = landed(rules, afterRescue(before, event), target.id, 0);
  return { battle: after.battle, events: [event, ...after.events] };
}

export const afterRescue = (
  battle: BattleState,
  { target, to }: Extract<BattleEvent, { type: "squadRescued" }>,
): BattleState => changeSquad(battle, target, { hex: to, sunk: 0 });
