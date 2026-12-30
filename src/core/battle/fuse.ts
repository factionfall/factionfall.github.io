// Bombs with a fuse (GAME_DESIGN §6): a kick or a shot only lights one, and it goes off when the round ends. Until then everybody can
// push it on, so it belongs to whoever touched it last. A lit one is another obstacle, so nothing more has to be kept.
import type { BattleEvent } from "../commands.ts";
import { type Hex, type HexKey, hexKey } from "../hex.ts";
import { obstacleDef, type Rules } from "../rules.ts";
import { burstDamageOf } from "./attack.ts";
import { explode, hexesAround } from "./explode.ts";
import { evenLuck } from "./luck.ts";
import type { BattleState, Squad } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/** What goes off when this round ends. */
export function burningDown(
  rules: Rules,
  { obstacles, board }: Pick<BattleState, "obstacles" | "board">,
): readonly { readonly hex: Hex; readonly radius: number; readonly attack: number }[] {
  return (Object.entries(obstacles) as [HexKey, string][]).flatMap(([key, id]) => {
    const { fuse, blast } = obstacleDef(rules, id);
    const hex = board[key]?.hex;
    return fuse && !fuse.lights && blast && hex ? [{ hex, radius: blast.radius, attack: blast.attack }] : [];
  });
}

/** Everywhere somebody will be hurt then. */
export const blownUpAt = (rules: Rules, battle: BattleState): readonly Hex[] =>
  burningDown(rules, battle).flatMap(({ hex, radius }) => hexesAround(battle, hex, radius));

/** What it will take from this squad if it is still there. Several do not add up. */
export const blastHarm = (rules: Rules, battle: BattleState, squad: Squad, attack: number): number =>
  attack > 0 ? burstDamageOf(rules, battle, squad, attack) : 0;

export function light(
  before: BattleState,
  { id: squad }: Squad,
  { obstacle, hex, leaves }: { obstacle: string; hex: Hex; leaves: string },
): Step {
  return {
    battle: { ...before, obstacles: { ...before.obstacles, [hexKey(hex)]: leaves } },
    events: [{ type: "fuseLit", squad, obstacle, hex, leaves }],
  };
}

/** A round has begun: every fuse that was burning has burnt down. */
export function burnDown(rules: Rules, battle: BattleState): Step {
  const hexes = burningDown(rules, battle).map(({ hex }) => hex);
  if (hexes.length === 0) return { battle, events: [] };
  return explode(rules, battle, null, { hexes, damage: () => 0 }, evenLuck);
}
