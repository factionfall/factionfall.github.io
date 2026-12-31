// Fear (GAME_DESIGN §6). Other than a shove, the target runs by itself: around whatever stands in the way and never over an edge,
// but straight through fire and into traps. It has turned its back, so it strikes nobody back in this round.
import type { AbilityDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { CLIFF } from "../ground.ts";
import { distance, type Hex, hexKey, neighbours, sameHex } from "../hex.ts";
import { moveCostOf, type Rules, unitDef } from "../rules.ts";
import { carry } from "./current.ts";
import { moveAlong, wayFrom } from "./shove.ts";
import {
  type BattleState,
  changeSquad,
  findSquad,
  heightAt,
  isBarred,
  isStanding,
  type Squad,
} from "./state.ts";
import { isTrapped } from "./trap.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

export function scare(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  target: Squad,
  { distance: far }: Extract<AbilityDef, { use: "scare" }>,
): Step | RuleError {
  if (unitDef(rules, target.unit).steady) return "steady";
  const way = wayOut(rules, battle, squad, target, far);
  const moved = way && moveAlong(rules, battle, target, way, way.length);
  if (!moved) return "noEffect";
  const { path } = moved;
  const there = findSquad(moved.battle, target.id);
  const carried = there && isStanding(there) ? carry(rules, moved.battle, target.id) : null;
  return {
    battle: changeSquad(carried?.battle ?? moved.battle, target.id, { countered: true }),
    events: [
      { type: "squadScared", squad: squad.id, target: target.id, path },
      ...moved.events,
      ...(carried?.events ?? []),
    ],
  };
}

/** The way to the farthest place it reaches within so many hexes, without where it stands. Null: nowhere is farther than here. */
export function wayOut(
  rules: Rules,
  battle: BattleState,
  { hex: from }: Squad,
  target: Squad,
  steps: number,
): readonly Hex[] | null {
  const taken = battle.squads.filter(isStanding);
  // Among equals the one that is most straight on: the same for both sides
  const straight = wayFrom(from, target.hex, steps)[steps - 1] ?? target.hex;
  const seen = new Set([hexKey(target.hex)]);
  let ends: (readonly Hex[])[] = [[]];
  let best: readonly Hex[] = [];
  const endOf = (way: readonly Hex[]) => way.at(-1) ?? target.hex;
  const better = (one: readonly Hex[], other: readonly Hex[]) =>
    distance(endOf(one), from) - distance(endOf(other), from) ||
    distance(endOf(other), straight) - distance(endOf(one), straight);
  for (let step = 0; step < steps; step++) {
    ends = ends.flatMap((way) => {
      const at = endOf(way);
      if (way.length > 0 && isTrapped(battle, target.side, hexKey(at))) return [];
      return neighbours(at).flatMap((next) => {
        const key = hexKey(next);
        const field = battle.board[key];
        if (!field || seen.has(key) || battle.obstacles[key] || isBarred(battle, target.side, key)) return [];
        if (moveCostOf(rules, target.unit, field.terrain) === null) return [];
        if (Math.abs(field.height - heightAt(battle, at)) >= CLIFF) return [];
        if (taken.some(({ hex }) => sameHex(hex, next))) return [];
        seen.add(key);
        return [[...way, field.hex]];
      });
    });
    for (const way of ends) if (better(way, best) > 0) best = way;
  }
  return distance(endOf(best), from) > distance(target.hex, from) ? best : null;
}
