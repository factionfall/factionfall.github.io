// Gates and the like (GAME_DESIGN §6): whoever stands beside one can strike it instead of an enemy, and after so many blows it is gone.
import type { BattleEvent } from "../commands.ts";
import { type Hex, hexKey } from "../hex.ts";
import type { Rules } from "../rules.ts";
import type { BattleState, Squad } from "./state.ts";

/** Until it is gone. 0: blows do nothing to it. */
export function blowsLeft({ obstacles = [] }: Pick<Rules, "obstacles">, id: string): number {
  const after = (one: string | undefined) => obstacles.find((other) => other.id === one)?.yields;
  let blows = 0;
  for (let next = after(id); next; next = after(next.leaves)) blows++;
  return blows;
}

/** One blow less that it stands. */
export function hew(
  before: BattleState,
  { id }: Squad,
  { obstacle, hex, leaves }: { obstacle: string; hex: Hex; leaves: string | undefined },
): { readonly battle: BattleState; readonly events: readonly BattleEvent[] } {
  const { [hexKey(hex)]: _, ...others } = before.obstacles;
  const struck: BattleEvent = { type: "obstacleStruck", squad: id, obstacle, hex, leaves: leaves ?? null };
  if (leaves !== undefined)
    return { battle: { ...before, obstacles: { ...others, [hexKey(hex)]: leaves } }, events: [struck] };
  const events: BattleEvent[] = [struck, { type: "obstacleBroken", obstacle, hex }];
  return { battle: { ...before, obstacles: others }, events };
}
