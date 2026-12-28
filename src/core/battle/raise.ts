// Walls that somebody raises (GAME_DESIGN §6). They are obstacles like all others, so they block both sides, stop shoves and give
// shelter. The state only remembers when they crumble, so nobody is walled in for good.
import type { AbilityDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { type Hex, type HexKey, hexKey } from "../hex.ts";
import { type Rules, terrainDef } from "../rules.ts";
import { arc } from "./barrier.ts";
import { type BattleState, type Crumbling, isStanding, type Squad } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/** Where there is room for a wall. */
function roomIn(rules: Rules, battle: BattleState): (hex: Hex) => true | RuleError {
  const taken = new Set(battle.squads.filter(isStanding).map(({ hex }) => hexKey(hex)));
  return (hex) => {
    const key = hexKey(hex);
    if (taken.has(key)) return "occupied";
    const field = battle.board[key];
    if (!field || battle.obstacles[key] || battle.traps[key]) return "noEffect";
    return terrainDef(rules, field.terrain).moveCost !== null || "noEffect";
  };
}

/** Those of the hexes where a wall can go, without raising any: whoever plans asks for each hex in each state. */
export function wallTargets(rules: Rules, battle: BattleState, hexes: readonly Hex[]): Hex[] {
  const room = roomIn(rules, battle);
  return hexes.filter((hex) => room(hex) === true);
}

/** The target has to be free. Beside it, it only goes where there is room. */
export function raiseWall(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  { obstacle, spread, rounds }: Extract<AbilityDef, { use: "raise" }>,
  target: Hex,
): Step | RuleError {
  const room = roomIn(rules, battle);
  const here = room(target);
  if (here !== true) return here;
  const hexes = arc(squad.hex, target, spread).filter((hex) => room(hex) === true);
  const event = {
    type: "wallRaised",
    squad: squad.id,
    obstacle,
    hexes,
    until: battle.round + rounds,
  } as const;
  return { battle: withWall(battle, event), events: [event] };
}

/** For the display as well: the same from the event. */
export function withWall(
  battle: BattleState,
  { obstacle, hexes, until }: { obstacle: string; hexes: readonly Hex[]; until: number },
): BattleState {
  const each = <T>(value: T) => Object.fromEntries(hexes.map((hex): [HexKey, T] => [hexKey(hex), value]));
  return {
    ...battle,
    obstacles: { ...battle.obstacles, ...each(obstacle) },
    crumbles: { ...battle.crumbles, ...each({ obstacle, until }) },
  };
}

/** A round has begun: takes away those whose time is up. What has been swept away before is only forgotten. */
export function endWalls(battle: BattleState): Step {
  const entries = Object.entries(battle.crumbles) as [HexKey, Crumbling][];
  const over = entries.filter(([, { until }]) => until < battle.round);
  if (over.length === 0) return { battle, events: [] };
  const left = Object.fromEntries(entries.filter(([, { until }]) => until >= battle.round));
  const standing = over.filter(([key, { obstacle }]) => battle.obstacles[key] === obstacle);
  const hexesOf = (walls: typeof standing) => walls.flatMap(([key]) => battle.board[key]?.hex ?? []);
  const kinds = [...new Set(standing.map(([, { obstacle }]) => obstacle))];
  const events = kinds.map((kind): BattleEvent => {
    const hexes = hexesOf(standing.filter(([, { obstacle }]) => obstacle === kind));
    return { type: "wallCrumbled", obstacle: kind, hexes };
  });
  const gone = hexesOf(standing);
  return { battle: { ...withoutWall(battle, gone), crumbles: left }, events };
}

export function withoutWall(battle: BattleState, hexes: readonly Hex[]): BattleState {
  const gone = new Set<string>(hexes.map(hexKey));
  const stay = <T>(all: Readonly<Record<HexKey, T>>) =>
    Object.fromEntries(Object.entries(all).filter(([key]) => !gone.has(key)));
  return { ...battle, obstacles: stay(battle.obstacles), crumbles: stay(battle.crumbles) };
}
