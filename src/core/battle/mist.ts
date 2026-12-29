// How far everybody can see. Mist (GAME_DESIGN §6): it comes and lifts again after every so many rounds. While it lies there nobody reaches further than
// they can see, neither with an attack nor with an ability. Everybody can count along.
import type { BattleEvent } from "../commands.ts";
import { type Hex, type HexKey, hexKey } from "../hex.ts";
import type { Rules } from "../rules.ts";
import type { BattleState, Shade } from "./state.ts";

/** Hexes that everybody can see in `round`. Infinite while the air is clear, as it is in the beginning. */
export function sightIn({ mist }: Pick<BattleState, "mist">, round: number): number {
  if (!mist || round < 1) return Number.POSITIVE_INFINITY;
  return Math.floor((round - 1) / mist.every) % 2 === 1 ? mist.sight : Number.POSITIVE_INFINITY;
}

export const sightNow = (battle: Pick<BattleState, "mist" | "round">): number =>
  sightIn(battle, battle.round);

/** Darkness lets one see their neighbours, see darken.ts. Steam does the same, see fire.ts. */
export const DARK = 1;

/** How far somebody on this hex reaches at most, with attacks and with abilities. `round`: missing = now. */
export function sightAt(
  battle: Pick<BattleState, "mist" | "round" | "shades">,
  hex: Hex,
  round = battle.round,
): number {
  const shade = battle.shades[hexKey(hex)];
  return shade && shade.until >= round ? DARK : sightIn(battle, round);
}

/** Also for the display, which knows only the event. */
export function withShades(
  battle: BattleState,
  { hexes, until }: { readonly hexes: readonly Hex[]; readonly until: number },
): BattleState {
  const shades: Record<HexKey, Shade> = { ...battle.shades };
  for (const hex of hexes) shades[hexKey(hex)] = { until: Math.max(until, shades[hexKey(hex)]?.until ?? 0) };
  return { ...battle, shades };
}

export function withoutShades(battle: BattleState, hexes: readonly Hex[]): BattleState {
  const gone = new Set<string>(hexes.map(hexKey));
  return {
    ...battle,
    shades: Object.fromEntries(Object.entries(battle.shades).filter(([key]) => !gone.has(key))),
  };
}

/** Rounds until it comes or lifts, this one included. Null: never. */
export const mistTurnsIn = ({ mist, round }: Pick<BattleState, "mist" | "round">): number | null =>
  mist && mist.every - ((round - 1) % mist.every);

/** A round has begun: only says so, because everything else follows from the number of the round. */
export function rollIn(
  _rules: Rules,
  battle: BattleState,
): { readonly battle: BattleState; readonly events: readonly BattleEvent[] } {
  const [before, now] = [sightIn(battle, battle.round - 1), sightNow(battle)];
  if (before === now) return { battle, events: [] };
  return { battle, events: [{ type: "mistMoved", sight: Number.isFinite(now) ? now : null }] };
}
