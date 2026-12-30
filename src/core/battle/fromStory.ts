// A battle as the story describes it, ready to be played.
import type { BattleDef, BattleSideDef, BattleTaskDef } from "../../story/types.ts";
import { fromOffset, hexKey, neighbours } from "../hex.ts";
import { readMap, readObstacles } from "../map.ts";
import { seedRng } from "../rng.ts";
import { obstacleDef, type Rules } from "../rules.ts";
import type { Controller, Difficulty, FactionId, GameState } from "../state.ts";
import { type Obstacles, type Side, startBattle, type Task } from "./state.ts";

export type BattleOptions = {
  readonly controllers: Readonly<Record<FactionId, Controller>>;
  readonly difficulty: Difficulty;
  /** Unsigned 32-bit integer. */
  readonly seed: number;
};

const PREFIX: Readonly<Record<Side, string>> = { attacker: "a", defender: "d" };

function taskOf(rules: Rules, def: BattleDef, task: BattleTaskDef, obstacles: Obstacles): Task {
  if (task.kind === "hold") return task;
  const keysOf = (places: readonly { readonly column: number; readonly row: number }[]) =>
    places.map(({ column, row }) => hexKey(fromOffset(column, row)));
  if (task.kind === "raze") return { ...task, at: keysOf(task.at) };
  if (task.kind === "fetch") {
    const thing = Object.values(obstacles).find((id) => obstacleDef(rules, id).carried);
    if (thing === undefined) throw new Error(`"${def.id}" has nothing to fetch`);
    return { ...task, thing, to: keysOf(task.to), bearer: null };
  }
  const { kind, side, to } = task;
  const squad = `${PREFIX[side]}${def[side].squads.length}`;
  return { kind, side, squad, to: keysOf(to) };
}

/** Attackers get the ids a1, a2, …, defenders d1, d2, … Throws if the story does not fit together. */
export function battleGame(
  rules: Rules,
  def: BattleDef,
  { controllers, difficulty, seed }: BattleOptions,
): GameState {
  const map = rules.maps.find(({ id }) => id === def.map);
  if (!map) throw new Error(`Unknown map "${def.map}"`);
  const side = ({ faction, squads }: BattleSideDef, prefix: string) => {
    if (!rules.factions.some(({ id }) => id === faction)) throw new Error(`Unknown faction "${faction}"`);
    return {
      faction,
      squads: squads.map(({ unit, column, row, health, sunk }, index) => ({
        id: `${prefix}${index + 1}`,
        unit,
        hex: fromOffset(column, row),
        ...(health !== undefined && { health }),
        ...(sunk !== undefined && { sunk }),
      })),
    };
  };
  const board = readMap(map);
  const around = def.circle?.at.flatMap(({ column, row }) => {
    const middle = fromOffset(column, row);
    return [middle, ...neighbours(middle)].map(hexKey).filter((key) => board.has(key));
  });
  const battle = startBattle(rules, {
    board,
    obstacles: readObstacles(map),
    puzzle: def.puzzle,
    captains: def.captains,
    goal: def.circle && { hexes: [...new Set(around)], needed: def.circle.points },
    task: def.task && taskOf(rules, def, def.task, readObstacles(map)),
    turncoats: def.turncoats && {
      round: def.turncoats.round,
      squads: def.turncoats.squads.map((position) => `${PREFIX.defender}${position + 1}`),
    },
    rhythm: def.rhythm,
    wind: def.wind,
    mist: def.mist,
    sides: { attacker: side(def.attacker, PREFIX.attacker), defender: side(def.defender, PREFIX.defender) },
  });
  return {
    story: rules.id,
    controllers,
    difficulty: { battle: difficulty, world: "normal" },
    random: seedRng(seed, "game"),
    world: null,
    battle,
  };
}
