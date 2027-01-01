// Settlements: what is built there, whom they send, who learns something, and where a new one can be.
import type { RealmDef } from "../../story/realm.ts";
import type { Amounts } from "../../story/types.ts";
import { distance, sameHex } from "../hex.ts";
import { type Rules, unitDef } from "../rules.ts";
import {
  type Band,
  type BandSquad,
  bandOf,
  canPay,
  changeBand,
  earn,
  fresh,
  placeOn,
  type RealmState,
  type Settlement,
  settlementOn,
  spotOf,
  structureOf,
} from "./state.ts";

/** Why something cannot be done now, the key of a text. */
export type Refusal = "built" | "busy" | "full" | "poor" | "noBand" | "bandFull" | "tooNear" | "taken";

const settlement = ({ settlements }: RealmState, id: string): Settlement => {
  const found = settlements.find((one) => one.id === id);
  if (!found) throw new Error(`"${id}" is no settlement of the player`);
  return found;
};

const changeSettlement = (state: RealmState, id: string, change: Partial<Settlement>): RealmState => ({
  ...state,
  settlements: state.settlements.map((one) => (one.id === id ? { ...one, ...change } : one)),
});

const allowed = (refusal: Refusal | null, what: string): void => {
  if (refusal) throw new Error(`${what}: ${refusal}`);
};

export const freeSlots = ({ slots, built, site }: Settlement): number =>
  slots - built.length - (site ? 1 : 0);

export function buildRefusal(
  def: RealmDef,
  state: RealmState,
  home: Settlement,
  structure: string,
): Refusal | null {
  if (home.built.includes(structure) || home.site?.structure === structure) return "built";
  if (freeSlots(home) < 1) return "full";
  if (home.site) return "busy";
  return canPay(state.purse, structureOf(def, structure).cost) ? null : "poor";
}

export function build(def: RealmDef, state: RealmState, id: string, structure: string): RealmState {
  allowed(buildRefusal(def, state, settlement(state, id), structure), structure);
  const { cost, rounds } = structureOf(def, structure);
  return changeSettlement(earn(state, cost, -1), id, { site: { structure, rounds } });
}

/** An army of the same people that stands there. */
export const guestOf = ({ bands }: RealmState, { hex, faction }: Settlement): Band | null =>
  bands.find((band) => distance(band.hex, hex) === 0 && band.faction === faction) ?? null;

/** Whom the settlement sends by now, and for how much. */
export const hiresOf = (
  def: RealmDef,
  { built, faction }: Settlement,
): readonly { readonly unit: string; readonly price: Amounts }[] =>
  built.flatMap((id) => {
    const { hires, price = {} } = structureOf(def, id);
    return (hires?.[faction] ?? []).map((unit) => ({ unit, price }));
  });

export function hireRefusal(
  def: RealmDef,
  state: RealmState,
  home: Settlement,
  price: Amounts,
): Refusal | null {
  const band = guestOf(state, home);
  if (!band) return "noBand";
  if (band.squads.length + 1 >= def.most) return "bandFull";
  return canPay(state.purse, price) ? null : "poor";
}

/** For the army that stands there: as many as it has room for and somebody can pay. */
export function hire(rules: Rules, def: RealmDef, state: RealmState, id: string, unit: string): RealmState {
  const home = settlement(state, id);
  const offer = hiresOf(def, home).find((one) => one.unit === unit);
  const band = guestOf(state, home);
  if (!offer || !band) throw new Error(`"${id}" cannot send "${unit}"`);
  allowed(hireRefusal(def, state, home, offer.price), unit);
  return changeBand(earn(state, offer.price, -1), band.person, {
    squads: [...band.squads, fresh(rules, unit)],
  });
}

/** Nobody has to keep somebody for whom there is no room. */
export function dismiss(state: RealmState, person: string, index: number): RealmState {
  const squads = bandOf(state, person)?.squads ?? [];
  return changeBand(state, person, { squads: squads.filter((_, at) => at !== index) });
}

export type Training = { readonly to: readonly string[]; readonly price: Amounts };

/** Whoever has won often enough has learned by doing, wherever they are. */
export const isProven = ({ proven }: RealmDef, { wins = 0 }: BandSquad): boolean =>
  proven !== undefined && wins >= proven;

const FREE: Amounts = {};
const sumOf = (price: Amounts): number => Object.values(price).reduce((sum, each) => sum + each, 0);

/** What a squad can become, and for how much. Whoever teaches may be anywhere in the realm. Null: nothing, or nobody does. */
export function trainingFor(
  rules: Rules,
  def: RealmDef,
  { settlements }: RealmState,
  squad: BandSquad,
): Training | null {
  const { unit } = squad;
  const to = unitDef(rules, unit).evolves?.to ?? [];
  if (to.length === 0) return null;
  if (isProven(def, squad)) return { to, price: FREE };
  const rank = rankOf(rules, unit) - 1;
  const prices = settlements
    .flatMap(({ built }) => built.map((id) => structureOf(def, id).trains?.[rank]))
    .filter((price) => price !== undefined);
  const [price] = prices.sort((a, b) => sumOf(a) - sumOf(b));
  return price ? { to, price } : null;
}

/** Whether somebody in the army can rise right now, and it can be paid for. */
export const canRise = (rules: Rules, def: RealmDef, state: RealmState, { squads }: Band): boolean =>
  squads.some((squad) => {
    const training = trainingFor(rules, def, state, squad);
    return training !== null && canPay(state.purse, training.price);
  });

/** From 1: how often it has become something else. */
export function rankOf(rules: Rules, unit: string): number {
  const before = rules.units.find(({ evolves }) => evolves?.to.includes(unit));
  return before ? rankOf(rules, before.id) + 1 : 1;
}

export function train(
  rules: Rules,
  def: RealmDef,
  state: RealmState,
  person: string,
  index: number,
  to: string,
): RealmState {
  const band = bandOf(state, person);
  const squad = band?.squads[index];
  const training = band && squad && trainingFor(rules, def, state, squad);
  if (!band || !squad || !training?.to.includes(to) || !canPay(state.purse, training.price))
    throw new Error(`"${person}" cannot train "${to}"`);
  // Wounds stay wounds
  const more = unitDef(rules, to).health - unitDef(rules, squad.unit).health;
  const risen = { unit: to, health: Math.max(1, squad.health + more) };
  const squads = band.squads.map((one, at) => (at === index ? risen : one));
  return changeBand(earn(state, training.price, -1), person, { squads });
}

/** Whether the army can found a settlement where it stands. */
export function foundRefusal(def: RealmDef, state: RealmState, { hex }: Band): Refusal | null {
  if (placeOn(def, hex)) return "taken";
  const { apart, cost } = def.founding;
  const homes = [...state.settlements.map((one) => one.hex), ...def.settlements.map(spotOf)];
  if (homes.some((home) => distance(home, hex) < apart)) return "tooNear";
  return canPay(state.purse, cost) ? null : "poor";
}

export function found(def: RealmDef, state: RealmState, person: string): RealmState {
  const band = bandOf(state, person);
  if (!band) throw new Error(`Nobody is called "${person}"`);
  allowed(foundRefusal(def, state, band), "found");
  const { hex, faction } = band;
  const number = state.settlements.filter(({ id }) => id.startsWith("new-")).length + 1;
  const home: Settlement = {
    ...{ id: `new-${number}`, faction, hex, slots: def.founding.slots },
    ...{ built: [], site: null },
  };
  const paid = earn(state, def.founding.cost, -1);
  return changeBand({ ...paid, settlements: [...paid.settlements, home] }, person, { moves: 0, half: false });
}

export type Chance = "build" | "hire";

/** What can be done there right now and is paid for: for whoever would forget it before the round ends. */
export function chancesOf(def: RealmDef, state: RealmState, home: Settlement): Chance[] {
  const open: Readonly<Record<Chance, boolean>> = {
    build: def.structures.some(({ id }) => buildRefusal(def, state, home, id) === null),
    hire: hiresOf(def, home).some(({ price }) => hireRefusal(def, state, home, price) === null),
  };
  return (["build", "hire"] as const).filter((one) => open[one]);
}
