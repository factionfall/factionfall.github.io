// Darkness on single hexes (GAME_DESIGN §6): whoever stands there reaches only their neighbours, whichever side they are on.
// Everybody sees everything all the same: where it is dark, for how long, and who stands in it. How far that lets somebody
// reach is in mist.ts.
import type { AbilityDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { type Hex, type HexKey, hexKey } from "../hex.ts";
import { type Rules, terrainDef } from "../rules.ts";
import { hexesAround } from "./obstacles.ts";
import type { BattleState, Shade, Squad } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

export function darken(
  rules: Rules,
  battle: BattleState,
  { id: squad }: Squad,
  { radius, rounds }: Extract<AbilityDef, { use: "darken" }>,
  target: Hex,
): Step | RuleError {
  const until = battle.round + rounds;
  // Only where somebody can stand
  const middle = { q: target.q, r: target.r };
  const hexes = hexesAround(battle, middle, radius).filter((hex) => {
    const field = battle.board[hexKey(hex)];
    return field && terrainDef(rules, field.terrain).moveCost !== null;
  });
  if (!hexes.some((hex) => (battle.shades[hexKey(hex)]?.until ?? 0) < until)) return "noEffect";
  const event = { type: "hexesDarkened", squad, target: middle, hexes, until } as const;
  return { battle: withShades(battle, event), events: [event] };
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

/** A round has begun: it lifts where its time is up. */
export function endShades(battle: BattleState): Step {
  const over = (Object.entries(battle.shades) as [HexKey, Shade][]).filter(
    ([, { until }]) => until < battle.round,
  );
  if (over.length === 0) return { battle, events: [] };
  const hexes = over.flatMap(([key]) => battle.board[key]?.hex ?? []);
  return { battle: withoutShades(battle, hexes), events: [{ type: "darknessLifted", hexes }] };
}
