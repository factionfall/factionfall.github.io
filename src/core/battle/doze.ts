// Sleepers (GAME_DESIGN §6): every blow that hurts somebody near one disturbs it, and at the last one it wakes up and breathes fire on
// everybody around it, friend and foe. How much more it stands is which obstacle is there, so nothing more has to be kept.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent } from "../commands.ts";
import { distance, type Hex, type HexKey, hexFrom, hexKey } from "../hex.ts";
import { obstacleDef, type Rules } from "../rules.ts";
import { burstDamageOf } from "./attack.ts";
import { explode, hexesAround } from "./explode.ts";
import { evenLuck } from "./luck.ts";
import { type BattleState, findSquad, type Squad } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Obstacles = BattleState["obstacles"];
export type Sleeper = NonNullable<ObstacleDef["dozes"]> & { readonly hex: Hex; readonly obstacle: string };

/** The AI asks for each blow it thinks about, and obstacles change seldom. */
const known = new WeakMap<Obstacles, readonly Sleeper[]>();

export function sleepersIn(rules: Rules, { obstacles }: Pick<BattleState, "obstacles">): readonly Sleeper[] {
  const before = known.get(obstacles);
  if (before) return before;
  const sleepers = Object.entries(obstacles).flatMap(([key, obstacle]) => {
    const { dozes } = obstacleDef(rules, obstacle);
    return dozes ? [{ ...dozes, obstacle, hex: hexFrom(key as HexKey) }] : [];
  });
  known.set(obstacles, sleepers);
  return sleepers;
}

/** Those that the next noise wakes up. */
export const lightSleepers = (rules: Rules, battle: Pick<BattleState, "obstacles">): readonly Sleeper[] =>
  sleepersIn(rules, battle).filter(({ breath }) => breath);

/** Everywhere somebody will be hurt then. */
export const breathAt = (rules: Rules, battle: BattleState): readonly Hex[] =>
  lightSleepers(rules, battle).flatMap(({ hex, radius }) => hexesAround(battle, hex, radius));

/** How many blows it takes until it wakes up, this one included. */
export function blowsUntil(rules: Rules, obstacle: string): number {
  let blows = 1;
  let { dozes } = obstacleDef(rules, obstacle);
  // The checks of a story see to it that this ends
  while (dozes && !dozes.breath) {
    blows++;
    dozes = obstacleDef(rules, dozes.leaves).dozes;
  }
  return blows;
}

/** What it will take from this squad if it is still there. */
export const breathHarm = (rules: Rules, battle: BattleState, squad: Squad): number =>
  Math.max(
    0,
    ...lightSleepers(rules, battle).map(({ hex, radius, breath }) =>
      breath && distance(hex, squad.hex) <= radius ? burstDamageOf(rules, battle, squad, breath.attack) : 0,
    ),
  );

/** `start`: where everybody stood when they were hit. However many blows a turn has, it is one noise. */
export function stir(
  rules: Rules,
  start: BattleState,
  before: BattleState,
  events: readonly BattleEvent[],
): Step {
  const sleepers = sleepersIn(rules, before);
  if (sleepers.length === 0) return { battle: before, events: [] };
  const hit = events.flatMap((event) =>
    event.type === "squadHit" ? (findSquad(start, event.target)?.hex ?? []) : [],
  );
  let battle = before;
  const woken: BattleEvent[] = [];
  for (const { hex, radius, leaves, breath, obstacle } of sleepers) {
    if (!hit.some((one) => distance(one, hex) <= radius)) continue;
    const hexes = breath ? hexesAround(battle, hex, radius).filter((one) => distance(one, hex) > 0) : [];
    battle = { ...battle, obstacles: { ...battle.obstacles, [hexKey(hex)]: leaves } };
    woken.push({ type: "sleeperStirred", obstacle, hex, leaves, hexes });
    if (!breath) continue;
    const { attack, burn } = breath;
    const now = battle;
    const damage = (other: Squad) => burstDamageOf(rules, now, other, attack);
    const after = explode(
      rules,
      battle,
      null,
      { hexes, damage, burn, from: obstacle, middle: hex, shakes: true, loud: true },
      evenLuck,
    );
    battle = after.battle;
    woken.push(...after.events);
  }
  return { battle, events: woken };
}
