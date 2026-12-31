// Plants that bite (GAME_DESIGN §6): as soon as somebody stands beside a hungry one it bites them, whoever they are, and then it chews
// for a while. How hungry it is is which obstacle is there, so nothing more has to be kept.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent } from "../commands.ts";
import { distance, type Hex, type HexKey, hexFrom, hexKey, neighbours } from "../hex.ts";
import { obstacleDef, type Rules } from "../rules.ts";
import { hurt, routed } from "./effects.ts";
import { type BattleState, isStanding, type Squad } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Obstacles = BattleState["obstacles"];
type Plant = NonNullable<ObstacleDef["snaps"]> & { readonly hex: Hex; readonly obstacle: string };
type Plants = {
  readonly hungry: readonly Plant[];
  /** Hungry once this round is over. */
  readonly soon: readonly Plant[];
  readonly chewing: readonly { readonly hex: Hex; readonly to: string }[];
};

/** Asked after everything that happens, and obstacles change seldom. */
const known = new WeakMap<Obstacles, Plants>();

export function plantsIn(rules: Rules, { obstacles }: Pick<BattleState, "obstacles">): Plants {
  const before = known.get(obstacles);
  if (before) return before;
  const all = Object.entries(obstacles).map(([key, obstacle]) => {
    const { snaps, digests } = obstacleDef(rules, obstacle);
    const next = digests === undefined ? undefined : obstacleDef(rules, digests).snaps;
    return { hex: hexFrom(key as HexKey), obstacle, snaps, digests, next };
  });
  const plants = {
    hungry: all.flatMap(({ hex, obstacle, snaps }) => (snaps ? [{ ...snaps, hex, obstacle }] : [])),
    soon: all.flatMap(({ hex, digests, next }) =>
      next && digests !== undefined ? [{ ...next, hex, obstacle: digests }] : [],
    ),
    chewing: all.flatMap(({ hex, digests }) => (digests === undefined ? [] : [{ hex, to: digests }])),
  };
  known.set(obstacles, plants);
  return plants;
}

/** Everywhere somebody is bitten, now or as soon as this round is over. */
export function snapsAt(rules: Rules, battle: BattleState): readonly Hex[] {
  const { hungry, soon } = plantsIn(rules, battle);
  return [...hungry, ...soon].flatMap(({ hex }) =>
    neighbours(hex).filter((next) => battle.board[hexKey(next)] !== undefined),
  );
}

/** What it will take from this squad at the end of the round if it is still there. */
export const biteHarm = (rules: Rules, battle: BattleState, { hex }: Squad): number =>
  plantsIn(rules, battle).soon.reduce(
    (sum, plant) => sum + (distance(plant.hex, hex) === 1 ? plant.harm : 0),
    0,
  );

/** Every hungry one with somebody beside it bites, whoever has most health left, and of those who have as much the first one. */
export function bite(rules: Rules, before: BattleState): Step {
  let battle = before;
  const events: BattleEvent[] = [];
  for (const { hex, obstacle, harm, leaves } of plantsIn(rules, before).hungry) {
    const [target] = battle.squads
      .filter((one) => isStanding(one) && distance(one.hex, hex) === 1)
      .sort((a, b) => b.health - a.health);
    if (!target) continue;
    const obstacles = { ...battle.obstacles, [hexKey(hex)]: leaves };
    const hit = hurt({ ...battle, obstacles }, target.id, harm);
    battle = hit.battle;
    events.push(
      { type: "plantSnapped", obstacle, hex, squad: target.id, leaves },
      { type: "squadHarmed", squad: target.id, terrain: null, by: obstacle, ...hit.loss },
      ...routed(hit.loss.health, target.id),
    );
  }
  return { battle, events };
}

/** Also for the display, which knows only the event. */
export const afterDigesting = (
  battle: BattleState,
  { changed }: Omit<Extract<BattleEvent, { type: "plantsDigested" }>, "type">,
): BattleState => ({
  ...battle,
  obstacles: { ...battle.obstacles, ...Object.fromEntries(changed.map(({ hex, to }) => [hexKey(hex), to])) },
});

/** A round has begun: all that chew are a little hungrier. */
export function digest(rules: Rules, battle: BattleState): Step {
  const { chewing } = plantsIn(rules, battle);
  if (chewing.length === 0) return { battle, events: [] };
  const digested = { type: "plantsDigested", changed: chewing } as const;
  return { battle: afterDigesting(battle, digested), events: [digested] };
}
