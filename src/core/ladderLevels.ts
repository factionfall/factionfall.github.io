// What squads of a ladder become beyond their ranks (GAME_DESIGN §6): levels come from experience alone, and each brings
// something that the player chooses.
import type { GrowthDef, LadderDef } from "../story/types.ts";
import type { LadderSquad, LadderState } from "./ladder.ts";
import { type Rules, unitDef } from "./rules.ts";

/** Experience for the next rank, on the highest one for the next level. Null: nothing is left to learn. */
export function neededBy(rules: Rules, def: LadderDef, { unit, level = 0 }: LadderSquad): number | null {
  const { evolves } = unitDef(rules, unit);
  if (evolves) return evolves.experience;
  const { levels } = def;
  return levels && level < levels.most ? levels.experience + level * levels.more : null;
}

/** With all the levels that its experience is enough for. Ranks wait for the player instead. */
export function grown(rules: Rules, def: LadderDef, squad: LadderSquad): LadderSquad {
  if (unitDef(rules, squad.unit).evolves) return squad;
  const needed = neededBy(rules, def, squad);
  if (needed === null) return { ...squad, experience: 0 };
  if (squad.experience < needed) return squad;
  const { experience, level = 0 } = squad;
  return grown(rules, def, { ...squad, experience: experience - needed, level: level + 1 });
}

/** What a level is worth by itself: the shield with which each battle begins. */
export const shieldOf = (def: LadderDef, level: number): number => level * (def.levels?.shield ?? 0);

/** What can be chosen for a level, empty in a ladder without levels. */
export const growthsOf = (rules: Rules, def: LadderDef): readonly GrowthDef[] =>
  def.levels ? (rules.growths ?? []) : [];

/** Levels for which nothing has been chosen yet. */
export const openGrowths = (
  rules: Rules,
  def: LadderDef,
  { level = 0, growths = [] }: LadderSquad,
): number => (growthsOf(rules, def).length > 0 ? Math.max(0, level - growths.length) : 0);

export function grow(
  rules: Rules,
  def: LadderDef,
  state: LadderState,
  id: string,
  chosen: string,
): LadderState {
  const squad = state.squads.find((one) => one.id === id);
  if (
    !squad ||
    openGrowths(rules, def, squad) === 0 ||
    !growthsOf(rules, def).some((one) => one.id === chosen)
  )
    throw new Error(`"${id}" cannot train "${chosen}" now`);
  const trained = { ...squad, growths: [...(squad.growths ?? []), chosen] };
  return { ...state, squads: state.squads.map((one) => (one === squad ? trained : one)) };
}

/** What enemies of a level have chosen: a little of everything, in turn. They have as many as they like. */
export function foeGrowths(rules: Rules, def: LadderDef, level: number): readonly string[] {
  const all = growthsOf(rules, def);
  return Array.from({ length: all.length > 0 ? level : 0 }, (_, index) => all[index % all.length]?.id ?? "");
}

/** For whoever does not want to choose: everybody gets a little of everything, whatever they have least of first. */
export function growAll(rules: Rules, def: LadderDef, state: LadderState): LadderState {
  const all = growthsOf(rules, def);
  const count = (squad: LadderSquad, id: string) => (squad.growths ?? []).filter((one) => one === id).length;
  const trained = (squad: LadderSquad): LadderSquad => {
    if (openGrowths(rules, def, squad) === 0) return squad;
    const least = Math.min(...all.map(({ id }) => count(squad, id)));
    const next = all.find(({ id }) => count(squad, id) === least);
    return next ? trained({ ...squad, growths: [...(squad.growths ?? []), next.id] }) : squad;
  };
  return { ...state, squads: state.squads.map(trained) };
}

/** From storage. Whatever is not known any more can be chosen again. */
export function readGrowths(rules: Rules, def: LadderDef, squad: LadderSquad): LadderSquad {
  const { growths: stored, ...bare } = squad;
  if (!Array.isArray(stored)) return bare;
  const known = stored.filter((id) => growthsOf(rules, def).some((one) => one.id === id));
  const growths = known.slice(0, bare.level ?? 0);
  return growths.length > 0 ? { ...bare, growths } : bare;
}
