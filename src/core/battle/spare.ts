// Scapegoats (GAME_DESIGN §6): a blow or a shot at somebody who stands beside one lands on it instead, whichever side they are on. That
// goes well until it has had enough. How patient it still is is which obstacle is there, so nothing more has to be kept.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent } from "../commands.ts";
import { distance, type Hex, type HexKey, hexFrom, hexKey } from "../hex.ts";
import { obstacleDef, type Rules } from "../rules.ts";
import { moveAlong, wayFrom } from "./shove.ts";
import type { BattleState, Squad } from "./state.ts";
import { holdsOut } from "./wind.ts";

type Step = { readonly battle: BattleState; readonly events: BattleEvent[] };
type Obstacles = BattleState["obstacles"];
type Goat = NonNullable<ObstacleDef["spares"]> & { readonly hex: Hex; readonly obstacle: string };

/** Asked for every blow anybody thinks about, and obstacles change seldom. */
const known = new WeakMap<Obstacles, readonly Goat[]>();

function goatsIn(rules: Rules, { obstacles }: Pick<BattleState, "obstacles">): readonly Goat[] {
  const before = known.get(obstacles);
  if (before) return before;
  const goats = Object.entries(obstacles).flatMap(([key, obstacle]) => {
    const { spares } = obstacleDef(rules, obstacle);
    return spares ? [{ ...spares, hex: hexFrom(key as HexKey), obstacle }] : [];
  });
  known.set(obstacles, goats);
  return goats;
}

/** The one that takes the next blow for whoever stands on `hex`: of several the one with most patience. */
export function goatFor(rules: Rules, battle: BattleState, hex: Hex): Goat | null {
  const near = goatsIn(rules, battle).filter((one) => distance(one.hex, hex) === 1);
  return near.find(({ butts }) => !butts) ?? near[0] ?? null;
}

/** Also for the display, which knows only the event. */
export function afterSparing(
  battle: BattleState,
  { hex, leaves }: Pick<Extract<BattleEvent, { type: "hitSpared" }>, "hex" | "leaves">,
): BattleState {
  const { [hexKey(hex)]: _, ...others } = battle.obstacles;
  return { ...battle, obstacles: leaves === null ? others : { ...others, [hexKey(hex)]: leaves } };
}

/** Instead of the blow. The last one is too much: it butts whoever has hidden beside it, and off it goes. */
export function spare(
  rules: Rules,
  before: BattleState,
  target: Squad,
  { hex, obstacle, leaves, butts = 0 }: Goat,
): Step {
  const spared = { type: "hitSpared" as const, squad: target.id, obstacle, hex, leaves: leaves ?? null };
  // Gone before anybody flies, or it would be in the way of itself
  const battle = afterSparing(before, spared);
  const moved =
    butts > 0 && !holdsOut(rules, target)
      ? moveAlong(rules, battle, target, wayFrom(hex, target.hex, butts), butts)
      : null;
  if (!moved) return { battle, events: [spared] };
  return {
    battle: moved.battle,
    events: [
      spared,
      ...(moved.path.length > 1
        ? [{ type: "squadCarried", squad: target.id, path: moved.path } as const]
        : []),
      ...moved.events,
    ],
  };
}
