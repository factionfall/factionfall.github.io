// The next morning: what comes in, what stands, who has rested, and what the enemy has taken back meanwhile.
import type { RealmDef } from "../../story/realm.ts";
import type { Amounts } from "../../story/types.ts";
import { distance } from "../hex.ts";
import type { Rules } from "../rules.ts";
import {
  type Band,
  earn,
  healed,
  incomeOf,
  isDue,
  type RealmState,
  type Settlement,
  settlementOn,
  spotOf,
  structureOf,
} from "./state.ts";

export type News =
  | { readonly type: "income"; readonly amounts: Amounts }
  | { readonly type: "built"; readonly settlement: string; readonly structure: string }
  /** `held`: an army was close enough, and nothing happened. */
  | { readonly type: "raid"; readonly place: string; readonly held: boolean }
  | { readonly type: "due" };

export function endRound(
  rules: Rules,
  def: RealmDef,
  before: RealmState,
): { readonly state: RealmState; readonly news: readonly News[] } {
  if (isDue(def, before)) throw new Error("There is no round left");
  const news: News[] = [];
  const settlements = before.settlements.map((home): Settlement => {
    const { site } = home;
    const rested = { ...home, hired: false };
    if (!site) return rested;
    if (site.rounds > 1) return { ...rested, site: { ...site, rounds: site.rounds - 1 } };
    news.push({ type: "built", settlement: home.id, structure: site.structure });
    return { ...rested, built: [...home.built, site.structure], site: null };
  });
  const round = before.round + 1;
  let state: RealmState = { ...before, round, settlements };
  for (const raid of def.raids.filter((one) => one.round === round)) {
    const place = def.places.find(({ id }) => id === raid.place);
    if (!place || !state.held.includes(place.id)) continue;
    const held = state.bands.some(({ hex }) => distance(hex, spotOf(place)) <= 1);
    news.push({ type: "raid", place: place.id, held });
    if (!held) state = { ...state, raided: [...state.raided, place.id] };
  }
  const amounts = incomeOf(def, state);
  if (Object.values(amounts).some((amount) => amount > 0)) news.unshift({ type: "income", amounts });
  state = earn(state, amounts);
  state = { ...state, bands: state.bands.map((band) => rested(rules, def, state, band)) };
  if (isDue(def, state)) news.push({ type: "due" });
  return { state, news };
}

/** Whoever has slept can march again. */
function rested(rules: Rules, def: RealmDef, state: RealmState, band: Band): Band {
  const home = settlementOn(state, band.hex);
  const care = home?.built.reduce((sum, id) => sum + (structureOf(def, id).heals ?? 0), 0) ?? 0;
  const percent = home ? def.rest.home + care : def.rest.field;
  return { ...restored(rules, band, percent), moves: def.march, half: false };
}

export const restored = (rules: Rules, band: Band, percent: number): Band => ({
  ...band,
  health: Math.min(100, band.health + percent),
  squads: band.squads.map((squad) => healed(rules, squad, percent)),
});
