// Armies on the map: how far they get, what they find, and whom they can attack.
import type { RealmDef } from "../../story/realm.ts";
import type { Amounts } from "../../story/types.ts";
import { findPath, type Hex, type HexKey, hexKey, neighbours, reachable, sameHex } from "../hex.ts";
import { type Rules, terrainDef } from "../rules.ts";
import {
  type Band,
  bandOf,
  changeBand,
  earn,
  explore,
  guardsOf,
  isExplored,
  isGuarded,
  landOf,
  placeOn,
  type RealmState,
} from "./state.ts";

export type Found = { readonly place: string; readonly gain: Amounts };

/** Only over ground that has been seen, and around everybody who would have to be fought. */
const stepsOn = (rules: Rules, def: RealmDef, state: RealmState) => (_: Hex, to: Hex) => {
  const field = landOf(def).get(hexKey(to));
  if (!field || !isExplored(state, to) || isGuarded(def, state, to)) return null;
  return terrainDef(rules, field.terrain).moveCost;
};

const isTaken = ({ bands }: RealmState, { person }: Band, hex: Hex): boolean =>
  bands.some((other) => other.person !== person && sameHex(other.hex, hex));

/** Where it can go in this round, without the hex it stands on. */
export function reachOf(rules: Rules, def: RealmDef, state: RealmState, band: Band): ReadonlySet<HexKey> {
  const reached = reachable(band.hex, band.moves, stepsOn(rules, def, state));
  return new Set(
    [...reached].flatMap(([key, { hex }]) =>
      sameHex(hex, band.hex) || isTaken(state, band, hex) ? [] : [key],
    ),
  );
}

/** Whom it can attack from where it stands. Whoever has not a single step left is too tired. */
export const foesOf = (def: RealmDef, state: RealmState, { hex, moves }: Band): readonly Hex[] =>
  moves > 0 ? neighbours(hex).filter((to) => isExplored(state, to) && isGuarded(def, state, to)) : [];

/** Throws if it cannot get there. Whatever nobody guards belongs to it as soon as it arrives. */
export function marchTo(
  rules: Rules,
  def: RealmDef,
  state: RealmState,
  person: string,
  to: Hex,
): { readonly state: RealmState; readonly found: Found | null } {
  const band = bandOf(state, person);
  const path = band && findPath(band.hex, to, stepsOn(rules, def, state), band.moves);
  if (!band || !path || !reachOf(rules, def, state, band).has(hexKey(to)))
    throw new Error(`"${person}" cannot go to ${hexKey(to)}`);
  const moved = changeBand(state, person, { hex: to, moves: band.moves - path.cost });
  return enter(def, explore(def, moved, path.hexes), to);
}

/** Takes the place there, if there is one. */
export function enter(
  def: RealmDef,
  state: RealmState,
  hex: Hex,
): { readonly state: RealmState; readonly found: Found | null } {
  const place = placeOn(def, hex);
  if (!place || guardsOf(def, state, place) || state.held.includes(place.id)) return { state, found: null };
  const { id, gain = {} } = place;
  return { state: earn({ ...state, held: [...state.held, id] }, gain), found: { place: id, gain } };
}
