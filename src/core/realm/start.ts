// The first morning of a realm, and reading one from storage.
import type { RealmBandDef, RealmDef } from "../../story/realm.ts";
import type { Hex } from "../hex.ts";
import { hexKey, sameHex } from "../hex.ts";
import type { Rules } from "../rules.ts";
import {
  type Band,
  type BandSquad,
  explore,
  fresh,
  isHome,
  landOf,
  ownOf,
  type RealmState,
  spotOf,
  welcome,
} from "./state.ts";

/** Of whom each leader is, by person. */
export type Leaders = Readonly<Record<string, string>>;

export const newBand = (rules: Rules, leaders: Leaders, { person, units }: RealmBandDef, hex: Hex): Band => ({
  ...{ person, faction: leaders[person] ?? "", hex, moves: 0, health: 100 },
  squads: units.map((unit) => fresh(rules, unit)),
});

export function startRealm(rules: Rules, def: RealmDef, leaders: Leaders): RealmState {
  const own = def.settlements.filter(isHome);
  const bands = def.bands.map((band) => {
    const home = own.find(({ faction }) => faction === leaders[band.person]) ?? own[0];
    if (!home) throw new Error("No settlement to begin in");
    return { ...newBand(rules, leaders, band, spotOf(home)), moves: def.march };
  });
  const settlements = own.map(ownOf);
  const begun: RealmState = {
    ...{ round: 1, purse: def.purse, bands, settlements },
    ...{ held: [], owners: {}, raided: [], explored: [] },
  };
  return explore(
    def,
    begun,
    settlements.map(({ hex }) => hex),
  );
}

/** From storage. Null if it is not (or no longer) a state of this map: then it begins anew. */
export function readRealm(rules: Rules, def: RealmDef, leaders: Leaders, stored: unknown): RealmState | null {
  const state = stored as RealmState | null;
  try {
    if (!state || !isCount(state.round, 1, def.rounds + 1)) return null;
    const land = landOf(def);
    const units = new Set(rules.units.map(({ id }) => id));
    const structures = new Set(def.structures.map(({ id }) => id));
    const places = new Set(def.places.map(({ id }) => id));
    const onLand = (hex: Hex) => land.has(hexKey(hex));
    const squad = ({ unit, health, wins = 0 }: BandSquad) =>
      units.has(unit) && isCount(health, 1, 9999) && isCount(wins, 0, 9999);
    const right =
      Object.keys(def.purse).every((id) => isCount(state.purse[id], 0, 99_999)) &&
      state.bands.length > 0 &&
      state.bands.every(
        ({ person, faction, hex, moves, half = false, health, squads }) =>
          leaders[person] === faction &&
          onLand(hex) &&
          isCount(moves, 0, def.march) &&
          typeof half === "boolean" &&
          isCount(health, 1, 100) &&
          squads.length < def.most &&
          squads.every(squad),
      ) &&
      state.settlements.length > 0 &&
      state.settlements.every(
        ({ id, faction, hex, slots, built, site }) =>
          typeof id === "string" &&
          def.people[faction] !== undefined &&
          onLand(hex) &&
          isCount(slots, 0, 99) &&
          built.every((one) => structures.has(one)) &&
          (site === null || (structures.has(site.structure) && isCount(site.rounds, 1, 99))),
      ) &&
      state.explored.every((key) => typeof key === "string");
    if (!right) return null;
    const known = (ids: readonly string[]) => ids.filter((id) => places.has(id));
    const owners = Object.fromEntries(
      Object.entries(state.owners ?? {}).filter(([id, faction]) => places.has(id) && def.people[faction]),
    );
    // Where somebody has founded a village there is no place any more that came to the map later
    const under = def.places.filter((place) =>
      state.settlements.some(({ hex }) => sameHex(hex, spotOf(place))),
    );
    const held = [...new Set([...known(state.held), ...under.map(({ id }) => id)])];
    return welcome(def, { ...state, held, owners, raided: known(state.raided) });
  } catch {
    return null;
  }
}

const isCount = (value: unknown, least: number, most: number): boolean =>
  Number.isSafeInteger(value) && Number(value) >= least && Number(value) <= most;
