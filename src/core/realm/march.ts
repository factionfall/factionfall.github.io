// Armies on the map: how far they get, what they find, and whom they can attack.
import type { RealmDef } from "../../story/realm.ts";
import type { Amounts } from "../../story/types.ts";
import {
  distance,
  findPath,
  type Hex,
  type HexKey,
  hexFrom,
  hexKey,
  neighbours,
  type Path,
  reachable,
  sameHex,
} from "../hex.ts";
import { type Rules, terrainDef } from "../rules.ts";
import {
  type Band,
  bandOf,
  changeBand,
  earn,
  explore,
  guardsOf,
  halvesOf,
  isExplored,
  isFoe,
  isGuarded,
  isRoad,
  landOf,
  leftOver,
  placeOn,
  type RealmState,
  welcome,
} from "./state.ts";

export type Found = { readonly place: string; readonly gain: Amounts };

/** In half steps. Only over ground that has been seen, and around everybody who would have to be fought. */
const stepsOn = (rules: Rules, def: RealmDef, state: RealmState) => (from: Hex, to: Hex) => {
  const field = landOf(def).get(hexKey(to));
  if (!field || !isExplored(state, to) || isGuarded(def, state, to)) return null;
  const cost = terrainDef(rules, field.terrain).moveCost;
  return isRoad(def, from, to) ? 1 : cost && 2 * cost;
};

const isTaken = ({ bands }: RealmState, { person }: Band, hex: Hex): boolean =>
  bands.some((other) => other.person !== person && sameHex(other.hex, hex));

/** Where it can go in this round, without the hex it stands on. */
export function reachOf(rules: Rules, def: RealmDef, state: RealmState, band: Band): ReadonlySet<HexKey> {
  const reached = reachable(band.hex, halvesOf(band), stepsOn(rules, def, state));
  return new Set(
    [...reached].flatMap(([key, { hex }]) =>
      sameHex(hex, band.hex) || isTaken(state, band, hex) ? [] : [key],
    ),
  );
}

/** Whom it can attack from where it stands. Whoever has not a single step left is too tired. */
export const foesOf = (def: RealmDef, state: RealmState, band: Band): readonly Hex[] =>
  halvesOf(band) > 0
    ? neighbours(band.hex).filter((to) => isExplored(state, to) && isFoe(def, state, to))
    : [];

/** The way it would take there, with its cost in half steps. Null: not in this round. */
export const routeTo = (rules: Rules, def: RealmDef, state: RealmState, band: Band, to: Hex): Path | null =>
  sameHex(band.hex, to) || isTaken(state, band, to)
    ? null
    : findPath(band.hex, to, stepsOn(rules, def, state), halvesOf(band));

/** Towards somebody it cannot walk up to in one go: as near as possible, and there with as many steps left as possible, for the attack. Null:
 * it stands beside them already, or gets no nearer. */
export function nearestTo(rules: Rules, def: RealmDef, state: RealmState, band: Band, goal: Hex): Hex | null {
  const now = distance(band.hex, goal);
  if (now <= 1) return null;
  const [near] = [...reachOf(rules, def, state, band)]
    .map(hexFrom)
    .map((hex) => ({
      hex,
      away: distance(hex, goal),
      cost: routeTo(rules, def, state, band, hex)?.cost ?? 0,
    }))
    .filter(({ away }) => away < now)
    .sort((a, b) => a.away - b.away || a.cost - b.cost);
  return near?.hex ?? null;
}

/** Throws if it cannot get there. Whatever nobody guards belongs to it as soon as it arrives. */
export function marchTo(
  rules: Rules,
  def: RealmDef,
  state: RealmState,
  person: string,
  to: Hex,
): { readonly state: RealmState; readonly found: Found | null } {
  const band = bandOf(state, person);
  const path = band && routeTo(rules, def, state, band, to);
  if (!band || !path) throw new Error(`"${person}" cannot go to ${hexKey(to)}`);
  const moved = changeBand(state, person, { hex: to, ...leftOver(halvesOf(band) - path.cost) });
  return enter(def, explore(def, moved, path.hexes), to, band.faction);
}

/** Takes the place there, if there is one, for an army of this people. */
export function enter(
  def: RealmDef,
  state: RealmState,
  hex: Hex,
  faction: string,
): { readonly state: RealmState; readonly found: Found | null } {
  const place = placeOn(def, hex);
  if (!place || guardsOf(def, state, place) || state.held.includes(place.id)) return { state, found: null };
  const { id, gain = {} } = place;
  const owners = { ...state.owners, [id]: faction };
  const taken = welcome(def, { ...state, held: [...state.held, id], owners });
  return { state: earn(taken, gain), found: { place: id, gain } };
}
