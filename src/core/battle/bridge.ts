// Rope bridges (GAME_DESIGN §6): ground over a chasm that is held at its ends. As soon as somebody cuts it loose there, or fire reaches it,
// all of it that hangs together falls, with everybody and everything on it. The way across is gone for the rest of the battle.
import type { BattleEvent } from "../commands.ts";
import { type Hex, hexKey, neighbours } from "../hex.ts";
import { obstacleDef, type Rules, terrainDef } from "../rules.ts";
import { withTerrain } from "./closing.ts";
import { cleared } from "./fire.ts";
import { plunge } from "./shove.ts";
import { type BattleState, isStanding } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/** What the bridge on this hex falls into. Undefined: there is none. */
const belowAt = (rules: Rules, { board }: Pick<BattleState, "board">, hex: Hex): string | undefined => {
  const field = board[hexKey(hex)];
  return field && terrainDef(rules, field.terrain).hangs;
};

/** All of the bridges of which one of these hexes is a part. */
export function bridgesAt(
  rules: Rules,
  battle: Pick<BattleState, "board">,
  reached: readonly Hex[],
): readonly Hex[] {
  const hexes = reached.filter((hex) => belowAt(rules, battle, hex) !== undefined);
  const seen = new Set(hexes.map(hexKey));
  // Grows while it is walked through
  for (const hex of hexes) {
    for (const next of neighbours(hex)) {
      if (seen.has(hexKey(next)) || belowAt(rules, battle, next) === undefined) continue;
      seen.add(hexKey(next));
      hexes.push(next);
    }
  }
  return hexes;
}

/** Everything that hangs on the obstacle on this hex. */
export const heldBy = (rules: Rules, battle: Pick<BattleState, "board">, post: Hex): readonly Hex[] =>
  bridgesAt(rules, battle, neighbours(post));

/** Whether an enemy, or anybody, could bring down what is below this hex from beside a post. The posts that hold it. */
export function postsOf(rules: Rules, battle: BattleState, hex: Hex): readonly Hex[] {
  const bridge = new Set(bridgesAt(rules, battle, [hex]).map(hexKey));
  if (bridge.size === 0) return [];
  return Object.entries(battle.obstacles).flatMap(([key, id]) => {
    const post = battle.board[key as keyof typeof battle.board]?.hex;
    if (!post || !obstacleDef(rules, id).tethers) return [];
    return neighbours(post).some((next) => bridge.has(hexKey(next))) ? [post] : [];
  });
}

/** The bridges of which one of these hexes is a part fall. */
export function dropBridges(rules: Rules, before: BattleState, reached: readonly Hex[]): Step {
  const hexes = bridgesAt(rules, before, reached);
  const to = hexes[0] && belowAt(rules, before, hexes[0]);
  if (to === undefined) return { battle: before, events: [] };
  let battle: BattleState = { ...before, board: withTerrain(before.board, hexes, to) };
  const events: BattleEvent[] = [{ type: "bridgeFell", hexes, to }];
  for (const hex of hexes) {
    const { [hexKey(hex)]: obstacle, ...obstacles } = battle.obstacles;
    battle = { ...cleared(battle, hex), obstacles };
    if (obstacle !== undefined) events.push({ type: "obstacleBroken", obstacle, hex });
    const squad = battle.squads.find((one) => isStanding(one) && hexKey(one.hex) === hexKey(hex));
    if (!squad) continue;
    const lost = plunge(battle, squad, hex);
    battle = lost.battle;
    events.push(...lost.events);
  }
  return { battle, events };
}
