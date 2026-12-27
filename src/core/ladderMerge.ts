// Two squads of a ladder become one (GAME_DESIGN §6): a strong one, and a place in the army is free again. Who they are decides
// what they can become, and those who have become one can go on merging where the story has something for them.
import type { Amounts, LadderDef, LadderMergeDef } from "../story/types.ts";
import {
  type Ancestor,
  formerOf,
  type LadderSquad,
  type LadderState,
  openRoles,
  pay,
  stepOf,
} from "./ladder.ts";
import { addDeeds } from "./ladderDeeds.ts";
import { putAway } from "./ladderGear.ts";
import { pointsOf } from "./ladderPerks.ts";
import { type Rules, unitDef } from "./rules.ts";
import { sumOf } from "./world/economy.ts";

/** Something that two squads can become. */
export type Fusion = { readonly unit: string; readonly cost: Amounts };

/** What a unit was at the beginning, and its rank today, from 1. */
export function originOf(rules: Rules, unit: string): { readonly first: string; readonly rank: number } {
  const former = formerOf(rules, unit);
  if (former === undefined) return { first: unit, rank: 1 };
  const { first, rank } = originOf(rules, former);
  return { first, rank: rank + 1 };
}

/** Roles that can be recruited at some time. The others are only there for whoever merges, and for the enemies. */
export const recruitRoles = ({ steps, unlocks = [] }: LadderDef): ReadonlySet<number> =>
  new Set([...steps.flatMap(({ joins }) => joins), ...unlocks.map(({ role }) => role)]);

/** Ways to merge that are open by now, whoever is in the army. */
export function openMerges(def: LadderDef, state: LadderState, victories: number): readonly LadderMergeDef[] {
  if (!stepOf(def, state)) return [];
  const [recruited, open] = [recruitRoles(def), openRoles(def, state, victories)];
  // In a division all battles of the series lie behind
  const now = (state.division ?? 0) > 0 ? def.steps.length : state.won + 1;
  return (def.merges ?? []).filter(
    ({ role, battle = 1 }) => battle <= now && (!recruited.has(role) || open.includes(role)),
  );
}

/** What two of them become, along the first talents, with a choice only at the end. */
export function formsOf(
  rules: Rules,
  def: LadderDef,
  faction: string,
  { role, to }: Pick<LadderMergeDef, "role" | "to">,
): readonly string[] {
  let forms: readonly string[] = [def.armies[faction]?.[role] ?? []].flat();
  for (let rank = 1; rank < to; rank++) {
    const [first] = forms;
    forms = first === undefined ? [] : (unitDef(rules, first).evolves?.to ?? []);
  }
  return forms;
}

/** Whether these two can go this way. Never two of the same: that would be collecting instead of deciding. */
function fit(
  rules: Rules,
  def: LadderDef,
  { faction }: LadderState,
  merge: LadderMergeDef,
  pair: readonly LadderSquad[],
): boolean {
  const both = pair.map(({ unit }) => {
    const { first, rank } = originOf(rules, unit);
    return { role: def.armies[faction]?.indexOf(first) ?? -1, rank };
  });
  return (
    new Set(both.map(({ role }) => role)).size === 2 &&
    both.every(({ role, rank }) => merge.of.includes(role) && rank >= merge.from) &&
    (merge.with === undefined || both.some(({ role }) => merge.with?.includes(role)))
  );
}

/** Squads that can merge with somebody now, whether or not the purse is full enough. Empty or at least two. */
export function mergersOf(
  rules: Rules,
  def: LadderDef,
  state: LadderState,
  victories: number,
): readonly LadderSquad[] {
  const open = openMerges(def, state, victories);
  return state.squads.filter((squad) =>
    state.squads.some((other) => open.some((merge) => fit(rules, def, state, merge, [squad, other]))),
  );
}

/** What two of them can become, empty if they cannot merge with each other. */
export function fusionsOf(
  rules: Rules,
  def: LadderDef,
  state: LadderState,
  victories: number,
  ids: readonly string[],
): readonly Fusion[] {
  const pair = state.squads.filter(({ id }) => ids.includes(id));
  if (pair.length !== 2 || ids.length !== 2) return [];
  return openMerges(def, state, victories)
    .filter((merge) => fit(rules, def, state, merge, pair))
    .flatMap((merge) =>
      formsOf(rules, def, state.faction, merge).map((unit) => ({ unit, cost: merge.cost })),
    );
}

/** Takes the place of the first one, with the higher level of the two. Experience and talents begin anew, the points come back. */
export function merge(
  rules: Rules,
  def: LadderDef,
  state: LadderState,
  victories: number,
  ids: readonly string[],
  unit: string,
): LadderState {
  const fusion = fusionsOf(rules, def, state, victories, ids).find((one) => one.unit === unit);
  if (!fusion) throw new Error(`"${ids.join('" and "')}" cannot become "${unit}" now`);
  const pair = state.squads.filter(({ id }) => ids.includes(id));
  // With what was chosen for them
  const { level = 0, growths } = pair.reduce((one, other) =>
    (other.level ?? 0) > (one.level ?? 0) ? other : one,
  );
  const [first] = pair;
  return {
    ...putAway(state, ids),
    purse: pair.reduce((purse, squad) => sumOf(purse, pointsOf(rules, squad)), pay(state, fusion.cost, unit)),
    squads: state.squads.flatMap((squad) => {
      if (!pair.includes(squad)) return [squad];
      if (squad !== first) return [];
      const { id, name } = squad;
      return [
        {
          ...{
            id,
            unit,
            experience: 0,
            ...(level > 0 && { level }),
            ...(growths && { growths }),
            ...(name !== undefined && { name }),
          },
          from: pair.map(ancestorOf),
          ...(pair.some(({ deeds }) => deeds) && { deeds: pair.map((one) => one.deeds).reduce(addDeeds) }),
        },
      ];
    }),
  };
}

const ancestorOf = ({ unit, name, from }: Ancestor): Ancestor => ({
  unit,
  ...(name !== undefined && { name }),
  ...(from && { from }),
});

/** Deeper than any story goes: storage could hold anything. */
const GENERATIONS = 8;

/** From storage: whoever is not known any more is left out, with those before them. */
export function readAncestors(rules: Rules, squad: LadderSquad): LadderSquad {
  const { from, ...bare } = squad;
  const known = ancestorsIn(rules, from, GENERATIONS);
  return known.length > 0 ? { ...bare, from: known } : bare;
}

function ancestorsIn(rules: Rules, stored: unknown, deep: number): readonly Ancestor[] {
  if (!Array.isArray(stored) || deep === 0) return [];
  return stored.slice(0, 2).flatMap((one: Partial<Ancestor> | null) => {
    const unit = rules.units.find(({ id }) => id === one?.unit)?.id;
    if (unit === undefined) return [];
    const from = ancestorsIn(rules, one?.from, deep - 1);
    const name = Number.isSafeInteger(one?.name) ? { name: Number(one?.name) } : {};
    return [{ unit, ...name, ...(from.length > 0 && { from }) }];
  });
}
