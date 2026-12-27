// The talent tree of a ladder (GAME_DESIGN §6): whoever has trained long enough learns talents for points that only few
// victories bring. The points are never lost: they come back when somebody leaves or becomes somebody else.
import type { Amounts, LadderDef, PerkDef } from "../story/types.ts";
import { type LadderSquad, type LadderState, pay } from "./ladder.ts";
import { perkDef, type Rules, unitDef } from "./rules.ts";
import { canPay, sumOf } from "./world/economy.ts";

export type Perk = {
  readonly perk: PerkDef;
  /** What has to be learned before, in order. */
  readonly after: readonly string[];
  readonly known: boolean;
  /** Can be learned now, whether or not the purse is full enough. */
  readonly open: boolean;
};
export type Branch = { readonly id: string; readonly perks: readonly Perk[] };

/** The whole tree as this squad sees it. Empty: the ladder has none, or the squad still has ranks before it. */
export function perksOf(rules: Rules, def: LadderDef, squad: LadderSquad): readonly Branch[] {
  if (!def.perks || unitDef(rules, squad.unit).evolves) return [];
  const { perks: known = [], level = 0 } = squad;
  const able = level >= def.perks.level && known.length < def.perks.most;
  const all = rules.perks ?? [];
  return [...new Set(all.map(({ branch }) => branch))].map((id) => {
    const own = all.filter(({ branch }) => branch === id);
    const perks = own.map((perk, index) => {
      const after = own.slice(0, index).map((one) => one.id);
      const has = known.includes(perk.id);
      return { perk, after, known: has, open: able && !has && after.every((one) => known.includes(one)) };
    });
    return { id, perks };
  });
}

/** Whether something can be learned now, with what is in the purse. */
export const canLearn = (
  rules: Rules,
  def: LadderDef,
  { purse }: Pick<LadderState, "purse">,
  squad: LadderSquad,
): boolean =>
  perksOf(rules, def, squad).some(({ perks }) =>
    perks.some(({ open, perk }) => open && canPay(purse, perk.cost)),
  );

export function learn(
  rules: Rules,
  def: LadderDef,
  state: LadderState,
  id: string,
  perk: string,
): LadderState {
  const squad = state.squads.find((one) => one.id === id);
  const all = squad ? perksOf(rules, def, squad).flatMap(({ perks }) => perks) : [];
  const found = all.find((one) => one.perk.id === perk);
  if (!squad || !found?.open) throw new Error(`"${id}" cannot learn "${perk}" now`);
  const learned = { ...squad, perks: [...(squad.perks ?? []), perk] };
  return {
    ...state,
    purse: pay(state, found.perk.cost, perk),
    squads: state.squads.map((one) => (one === squad ? learned : one)),
  };
}

/** Everything that was paid for what a squad has learned. */
export const pointsOf = (rules: Rules, { perks = [] }: Pick<LadderSquad, "perks">): Amounts =>
  perks.reduce((sum: Amounts, id) => sumOf(sum, perkDef(rules, id).cost), {});

/** From storage: only what could have been learned, one after the other. Whatever is not possible is left out. */
export function readPerks(rules: Rules, def: LadderDef, squad: LadderSquad): LadderSquad {
  const { perks: stored, ...bare } = squad;
  if (!Array.isArray(stored)) return bare;
  const known = stored.reduce((before: readonly string[], id: unknown) => {
    const possible = perksOf(rules, def, { ...bare, perks: before }).flatMap(({ perks }) => perks);
    return possible.some(({ open, perk }) => open && perk.id === id) ? [...before, String(id)] : before;
  }, []);
  return known.length > 0 ? { ...bare, perks: known } : bare;
}
