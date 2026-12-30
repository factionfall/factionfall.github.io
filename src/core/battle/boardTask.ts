// The task of a drawn board (GAME_DESIGN §6): where a guest has to get to, where the gate stands or the banner, and what is around them.
// The only things on such a board that one side has and the other has not.
import type { BoardDef, TaskDef } from "../../story/types.ts";
import { fromOffset, type Hex, type HexKey, hexKey } from "../hex.ts";
import { ZONE } from "../world/deploy.ts";
import type { Side, Task } from "./state.ts";
import { GUEST } from "./task.ts";

/** Rows in the middle of the edge where whoever is escorted, or carries something, has arrived. */
const ARRIVAL = 4;
/** Hexes of wall on both sides of a gate. */
const WALL = 2;
/** Free columns between a banner and where its guards start. From further back nobody got it home. */
const AHEAD = 1;

/** `turn`: where a hex lies for whoever looks from the other edge. */
export type Turn = (hex: Hex) => Hex;

/** In a row that three can reach from the front. Seen from the left edge: a gate stands at the back of whoever has to guard it, with the
 * castle beyond the board, and a banner some way in front of them. */
function guarded({ columns, rows }: BoardDef, kind: "raze" | "fetch", step = 0): Hex {
  const middle = rows / 2 - 1;
  return fromOffset(columns - 1 - (kind === "raze" ? 0 : ZONE + AHEAD), middle - (middle % 2) + step);
}

const fromSide = (side: Side, turn: Turn): Turn => (side === "attacker" ? (hex) => hex : turn);

/** What only stands there because of the task, before anything else is put on the board. */
export function plantedFor(
  def: BoardDef,
  turn: Turn,
): readonly { readonly hex: Hex; readonly obstacle: string }[] {
  const { task } = def;
  if (task?.kind !== "raze" && task?.kind !== "fetch") return [];
  const from = fromSide(task.side, turn);
  if (task.kind === "fetch") return [{ hex: from(guarded(def, "fetch")), obstacle: task.thing }];
  const steps = Array.from({ length: 2 * WALL + 1 }, (_, index) => index - WALL);
  return steps.map((step) => ({
    hex: from(guarded(def, "raze", step)),
    obstacle: step === 0 ? task.gate : task.wall,
  }));
}

export function tasked(
  def: BoardDef,
  wanted: TaskDef,
  turn: Turn,
): { readonly task: Task; readonly guest?: { readonly side: Side; readonly unit: string } } {
  if (wanted.kind === "hold") return { task: wanted };
  const { side } = wanted;
  const from = fromSide(side, turn);
  if (wanted.kind === "raze")
    return { task: { kind: "raze", side, at: [hexKey(from(guarded(def, "raze")))] } };
  const top = (def.rows - Math.min(ARRIVAL, def.rows)) / 2;
  const edge = Array.from({ length: def.rows - 2 * top }, (_, index) => fromOffset(0, top + index));
  const keys = (place: Turn): HexKey[] => edge.map((hex) => hexKey(place(from(hex))));
  // Home with the banner, but across the board with a guest
  if (wanted.kind === "fetch")
    return { task: { kind: "fetch", side, thing: wanted.thing, to: keys((hex) => hex), bearer: null } };
  return { task: { kind: "escort", side, squad: GUEST, to: keys(turn) }, guest: { side, unit: wanted.unit } };
}
