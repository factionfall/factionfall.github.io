// Heirlooms of a ladder (GAME_DESIGN §6): a few times in a series the player takes one of three for the whole army and keeps it.
// Which ones are offered follows from the seed, so nobody gets others by asking again.
import type { Amounts, BoardFeatureDef, HeirloomDef, LadderDef } from "../story/types.ts";
import { type LadderState, stepOf } from "./ladder.ts";
import { createRng, seedRng } from "./rng.ts";
import { heirloomDef, type Rules } from "./rules.ts";
import { sumOf } from "./world/economy.ts";

type Owned = Pick<LadderState, "heirlooms">;

const heldBy = (rules: Rules, { heirlooms = [] }: Owned): readonly HeirloomDef[] =>
  heirlooms.map((id) => heirloomDef(rules, id));

/** How many the army can have by now. */
function dueBy(
  { heirlooms }: LadderDef,
  { division = 0, won }: Pick<LadderState, "division" | "won">,
): number {
  if (!heirlooms) return 0;
  const { from, most } = heirlooms;
  // In a division all battles of the series lie behind
  return Math.min(most, division > 0 ? from.length + division : from.filter((one) => one <= won + 1).length);
}

/** What can be taken now. Empty: nothing, or not before the next victories. */
export function heirloomOffers(rules: Rules, def: LadderDef, state: LadderState): readonly HeirloomDef[] {
  const { heirlooms: held = [] } = state;
  if (!def.heirlooms || !stepOf(def, state) || dueBy(def, state) <= held.length) return [];
  const left = (rules.heirlooms ?? []).filter(({ id }) => !held.includes(id));
  const rng = createRng(seedRng(state.seed, `heirloom ${held.length}`));
  const offers: HeirloomDef[] = [];
  while (offers.length < def.heirlooms.offers && left.length > 0)
    offers.push(...left.splice(rng.int(left.length), 1));
  return offers;
}

export function takeHeirloom(rules: Rules, def: LadderDef, state: LadderState, id: string): LadderState {
  if (!heirloomOffers(rules, def, state).some((heirloom) => heirloom.id === id))
    throw new Error(`No heirloom "${id}" now`);
  return { ...state, heirlooms: [...(state.heirlooms ?? []), id] };
}

const VALUES = ["health", "attack", "armour", "speed", "range", "initiative", "ability", "steady"] as const;

/** Those that change the squads themselves: they become part of their id in battle, like what a squad has learned. */
export const heirloomsOnSquads = (rules: Rules, state: Owned): readonly string[] =>
  heldBy(rules, state).flatMap((heirloom) =>
    VALUES.some((value) => heirloom[value] !== undefined) ? [heirloom.id] : [],
  );

/** With which each squad begins, on top of its own. */
export const heirloomShield = (rules: Rules, state: Owned): number =>
  heldBy(rules, state).reduce((sum, { shield = 0 }) => sum + shield, 0);

export const heirloomFeatures = (rules: Rules, state: Owned): readonly BoardFeatureDef[] =>
  heldBy(rules, state).flatMap(({ features = [] }) => features);

/** On top of what a victory brings. */
export const heirloomReward = (rules: Rules, state: Owned): Amounts =>
  heldBy(rules, state).reduce((sum: Amounts, { reward = {} }) => sumOf(sum, reward), {});

/** What a squad learns, with whatever helps it. */
export function withHeirlooms(rules: Rules, state: Owned, learned: number): number {
  const percent = heldBy(rules, state).reduce((sum, { experience = 0 }) => sum + experience, 0);
  return learned + Math.floor((learned * percent) / 100);
}

/** From storage. Whatever is not known any more can be chosen again. */
export function readHeirlooms(
  rules: Rules,
  def: LadderDef,
  state: LadderState,
  stored: unknown,
): LadderState {
  if (!Array.isArray(stored)) return state;
  const known = [...new Set(stored)].filter((id) => rules.heirlooms?.some((heirloom) => heirloom.id === id));
  const heirlooms = known.slice(0, dueBy(def, state));
  return heirlooms.length > 0 ? { ...state, heirlooms } : state;
}
