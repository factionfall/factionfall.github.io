// Banners that have to be fetched (GAME_DESIGN §6): on the board one is an obstacle, and whoever takes it up is its bearer in the task.
// It never gets lost: if the bearer falls or changes sides, or the ground below it is gone, it stands again as near as possible.
import type { BattleEvent, RuleError } from "../commands.ts";
import { distance, type Hex, type HexKey, hexKey } from "../hex.ts";
import { type Rules, terrainDef } from "../rules.ts";
import {
  type BattleState,
  findSquad,
  isStanding,
  type Obstacles,
  type Squad,
  type SquadId,
} from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

export function takeUp(
  battle: BattleState,
  squad: Squad,
  { obstacle, hex }: { obstacle: string; hex: Hex },
): Step | RuleError {
  const { task } = battle;
  if (task?.kind !== "fetch" || task.side !== squad.side || task.thing !== obstacle) return "noEffect";
  const taken = { type: "burdenTaken", squad: squad.id, obstacle, hex } as const;
  return { battle: afterTaking(battle, taken), events: [taken] };
}

/** Also for the display, which knows only the event. */
export function afterTaking(battle: BattleState, { squad, hex }: { squad: SquadId; hex: Hex }): BattleState {
  const { [hexKey(hex)]: _, ...obstacles } = battle.obstacles;
  return { ...withBearer(battle, squad), obstacles };
}

export const afterLeaving = (
  battle: BattleState,
  { obstacle, hex }: { obstacle: string; hex: Hex },
): BattleState => ({
  ...withBearer(battle, null),
  obstacles: { ...battle.obstacles, [hexKey(hex)]: obstacle },
});

const withBearer = (battle: BattleState, bearer: SquadId | null): BattleState =>
  battle.task?.kind === "fetch" ? { ...battle, task: { ...battle.task, bearer } } : battle;

/** Where it stands, null while somebody carries it. */
export function standsAt(
  { board }: Pick<BattleState, "board">,
  obstacles: Obstacles,
  thing: string,
): Hex | null {
  const found = (Object.keys(obstacles) as HexKey[]).find((key) => obstacles[key] === thing);
  return (found && board[found]?.hex) ?? null;
}

/** `start`: as it was before what has just happened. */
export function putDown(rules: Rules, start: BattleState, battle: BattleState): Step {
  const { task } = battle;
  if (task?.kind !== "fetch") return { battle, events: [] };
  const bearer = task.bearer === null ? undefined : findSquad(battle, task.bearer);
  if (bearer && isStanding(bearer) && bearer.side === task.side) return { battle, events: [] };
  if (!bearer && standsAt(battle, battle.obstacles, task.thing)) return { battle, events: [] };
  const from = bearer?.hex ?? standsAt(start, start.obstacles, task.thing);
  const hex = from && nearestFree(rules, battle, from);
  if (!hex) return { battle, events: [] };
  const left = { type: "burdenLeft", obstacle: task.thing, hex } as const;
  return { battle: afterLeaving(battle, left), events: [left] };
}

/** Where somebody could stand beside it, or fetch it from. The first of the board among equals. */
function nearestFree(rules: Rules, { board, obstacles, squads }: BattleState, from: Hex): Hex | null {
  const taken = new Set(squads.filter(isStanding).map(({ hex }) => hexKey(hex)));
  let best: Hex | null = null;
  for (const { hex, terrain } of Object.values(board)) {
    const key = hexKey(hex);
    const { moveCost, chasm } = terrainDef(rules, terrain);
    if (moveCost === null || chasm || taken.has(key) || obstacles[key] !== undefined) continue;
    if (!best || distance(hex, from) < distance(best, from)) best = hex;
  }
  return best;
}
