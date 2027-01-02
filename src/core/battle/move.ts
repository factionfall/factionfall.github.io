// Where a squad can go (GAME_DESIGN §6).
import { groundCost } from "../ground.ts";
import {
  findPath,
  type Hex,
  type HexKey,
  hexKey,
  neighbours,
  type Path,
  pathTo,
  type Reached,
  reachable,
  type StepCost,
  sameHex,
} from "../hex.ts";
import { type Rules, unitDef } from "../rules.ts";
import { isFireproof } from "./effects.ts";
import { paceOf } from "./sink.ts";
import { type BattleState, isBarred, isStanding, type Squad } from "./state.ts";
import { isTrapped } from "./trap.ts";

/** Hexes where the squad can end its move, without the one it stands on. */
export function moveTargets(rules: Rules, battle: BattleState, squad: Squad): Hex[] {
  const occupied = occupants(battle);
  const reach = reachOf(rules, battle, squad);
  const walked = [...reach].filter(([key]) => !occupied.has(key)).map(([, { hex }]) => hex);
  if (!entryOf(rules, battle, squad, reach, occupied)) return walked;
  return [
    ...walked,
    ...exitsOf(battle, squad, occupied).filter((hex) => !reach.has(hexKey(hex)) && !sameHex(hex, squad.hex)),
  ];
}

/** The path a move to `to` takes, or null if the squad cannot get there this turn. */
export function movePath(rules: Rules, battle: BattleState, squad: Squad, to: Hex): Path | null {
  if (occupants(battle).has(hexKey(to))) return null;
  const path = pathTo(reachOf(rules, battle, squad), to);
  const burns = path?.hexes.slice(1, -1).some((hex) => battle.fires[hexKey(hex)]);
  if (!burns || isFireproof(rules, squad.unit)) return path;
  return aroundFire(rules, battle, squad, to) ?? path;
}

/** Nobody walks through fire who gets there without it. Null: it cannot be done with the steps of this turn. */
function aroundFire(rules: Rules, battle: BattleState, squad: Squad, to: Hex): Path | null {
  const step = stepCost(rules, battle, squad, occupants(battle));
  const cool: StepCost = (from, next) =>
    battle.fires[hexKey(next)] && !sameHex(next, to) ? null : step(from, next);
  return findPath(squad.hex, to, cool, paceOf(rules, battle, squad));
}

/**
 * For whoever walks through fire: over burning ground that they get to, or stand on already, to any other. `path` leads to the
 * first one and is only the start if that is where they stand. Null: there is no such way.
 */
export function throughFire(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  to: Hex,
): { readonly path: readonly Hex[]; readonly to: Hex } | null {
  const occupied = occupants(battle);
  const reach = reachOf(rules, battle, squad);
  const entry = entryOf(rules, battle, squad, reach, occupied);
  const exit = exitsOf(battle, squad, occupied).find((hex) => sameHex(hex, to));
  if (!entry || !exit || sameHex(entry, exit)) return null;
  const path = sameHex(entry, squad.hex) ? [squad.hex] : pathTo(reach, entry)?.hexes;
  return path ? { path, to: exit } : null;
}

/** The burning hex that is the shortest way for it. */
function entryOf(
  rules: Rules,
  { fires }: BattleState,
  { unit, hex }: Squad,
  reach: Reach,
  occupied: ReadonlyMap<HexKey, Squad>,
): Hex | null {
  if (!unitDef(rules, unit).firewalks) return null;
  if (fires[hexKey(hex)]) return hex;
  let best: Reached | null = null;
  for (const [key, reached] of reach)
    if (fires[key] && !occupied.has(key) && (!best || reached.cost < best.cost)) best = reached;
  return best?.hex ?? null;
}

/** Fire is only ever where somebody can stand. */
const exitsOf = (battle: BattleState, { side }: Squad, occupied: ReadonlyMap<HexKey, Squad>): Hex[] =>
  (Object.keys(battle.fires) as HexKey[]).flatMap((key) =>
    occupied.has(key) || battle.obstacles[key] || isBarred(battle, side, key)
      ? []
      : (battle.board[key]?.hex ?? []),
  );

type Reach = ReadonlyMap<HexKey, Reached>;

// Whoever looks for something to do asks for all goals first, and then for the way to each. A state never changes
const known = new WeakMap<BattleState, WeakMap<Squad, { readonly rules: Rules; readonly reach: Reach }>>();

/** Everywhere the squad can get to this turn, places taken by others included. */
function reachOf(rules: Rules, battle: BattleState, squad: Squad): Reach {
  const squads = known.get(battle) ?? new WeakMap();
  known.set(battle, squads);
  const before = squads.get(squad);
  if (before?.rules === rules) return before.reach;
  const reach = reachable(
    squad.hex,
    paceOf(rules, battle, squad),
    stepCost(rules, battle, squad, occupants(battle)),
  );
  squads.set(squad, { rules, reach });
  return reach;
}

function occupants(battle: BattleState): Map<HexKey, Squad> {
  return new Map(battle.squads.filter(isStanding).map((squad) => [hexKey(squad.hex), squad]));
}

/** Own squads let each other through, enemies block and stop whoever comes next to them, or into a trap of theirs. */
function stepCost(rules: Rules, battle: BattleState, squad: Squad, occupied: Map<HexKey, Squad>): StepCost {
  const enemies = battle.squads.filter((other) => other.side !== squad.side && isStanding(other));
  const controlled = new Set(enemies.flatMap(({ hex }) => neighbours(hex).map(hexKey)));
  return (from, to) => {
    // The start is exempt: leaving a zone of control is free
    const held = controlled.has(hexKey(from)) || isTrapped(battle, squad.side, hexKey(from));
    if (!sameHex(from, squad.hex) && held) return null;
    const key = hexKey(to);
    const field = battle.board[key];
    if (!field || battle.obstacles[key] || isBarred(battle, squad.side, key)) return null;
    const other = occupied.get(key);
    if (other && other.side !== squad.side) return null;
    return groundCost(rules, squad.unit, battle.board[hexKey(from)], field);
  };
}
