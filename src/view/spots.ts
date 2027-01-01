// Ways and places of whatever moves on the board, worked out without a board.
import type { Squad } from "../core/battle/state.ts";
import type { Spot } from "./hexLayout.ts";

export function between(from: Spot, to: Spot, part: number): Spot {
  const mix = (start: number, end: number) => start + (end - start) * part;
  return { x: mix(from.x, to.x), y: mix(from.y, to.y), height: mix(from.height, to.height) };
}

/** Slow at the beginning and at the end. */
export const eased = (time: number): number => time * time * (3 - 2 * time);

/** The end of a hit without the blow: nobody has struck them. */
export const startled = (time: number): number => 0.35 + 0.65 * time;

/** Falling out of sight. */
export const sunk = (spot: Spot, time: number): Spot => lowered(spot, 16 * Math.max(0, time) ** 2);

/** How far below the ground somebody stands after so many turns in quicksand, in levels: to the ankles, to the waist, and gone. */
const DEPTHS = [0, 0.5, 1.25, 3.6];
export const lowered = (spot: Spot, levels: number): Spot => ({ ...spot, height: spot.height - levels });
export const depthOf = (squad: Pick<Squad, "sunk"> | undefined): number => DEPTHS[squad?.sunk ?? 0] ?? 0;

export function along(path: readonly Spot[], time: number): Spot {
  const way = time * (path.length - 1);
  const step = Math.min(Math.floor(way), path.length - 2);
  const [from, to] = [path[Math.max(0, step)], path[step + 1]];
  if (!from || !to) return path[0] ?? { x: 0, y: 0, height: 0 };
  return between(from, to, way - step);
}

export function shaken({ x, y, height }: Spot, time: number): Spot {
  return { x: x + Math.sin(time * 40) * 4 * (1 - time), y, height };
}
