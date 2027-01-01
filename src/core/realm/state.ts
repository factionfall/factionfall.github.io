// What is kept of a map on which armies are raised (GAME_DESIGN §6, "Raising armies"): plain JSON, part of the state of a campaign.
import type { GuardsDef, PlaceDef, RealmDef, SettlementDef, StructureDef } from "../../story/realm.ts";
import type { Amounts } from "../../story/types.ts";
import { distance, fromOffset, type Hex, type HexKey, hexKey, sameHex } from "../hex.ts";
import { type FieldMap, readMap } from "../map.ts";
import { type Rules, unitDef } from "../rules.ts";

export type BandSquad = {
  readonly unit: string;
  readonly health: number;
  /** Victories since it has last risen. Missing = none. */
  readonly wins?: number;
};

/** An army of one people. What its leader is by now stands in the campaign (`forms`). */
export type Band = {
  /** Who leads it, by `CampaignDef.people`. */
  readonly person: string;
  readonly faction: string;
  readonly hex: Hex;
  /** Steps left for this round. */
  readonly moves: number;
  /** And half a step more, as roads leave it over. Missing in older saves = no. */
  readonly half?: boolean;
  /** Of the leader, in percent: they can become something else on the way. */
  readonly health: number;
  /** Without the leader. */
  readonly squads: readonly BandSquad[];
};

/** Belongs to the player. All others only stand in the pack. */
export type Settlement = {
  /** Of the pack, or "new-<number>". */
  readonly id: string;
  readonly faction: string;
  readonly hex: Hex;
  readonly slots: number;
  /** In the order in which they were built. */
  readonly built: readonly string[];
  /** `rounds`: mornings until it stands. */
  readonly site: { readonly structure: string; readonly rounds: number } | null;
};

export type RealmState = {
  /** From 1. After the last one the enemy is there. */
  readonly round: number;
  readonly purse: Amounts;
  readonly bands: readonly Band[];
  readonly settlements: readonly Settlement[];
  /** Places that belong to the player, or are used up. */
  readonly held: readonly string[];
  /** By place: the people whose army took it. Missing in older saves, see `ownerOf`. */
  readonly owners?: Readonly<Record<string, string>>;
  /** Places that the enemy has taken back, and holds. */
  readonly raided: readonly string[];
  readonly explored: readonly HexKey[];
};

const maps = new WeakMap<RealmDef, FieldMap>();

/** The land, by hex. */
export function landOf(def: RealmDef): FieldMap {
  const land = maps.get(def) ?? readMap({ id: "realm", ...def.map });
  maps.set(def, land);
  return land;
}

const roads = new WeakMap<RealmDef, ReadonlySet<string>>();
const link = (from: Hex, to: Hex) => `${hexKey(from)} ${hexKey(to)}`;

/** Whether a road leads from one hex to the one beside it. */
export function isRoad(def: RealmDef, from: Hex, to: Hex): boolean {
  let links = roads.get(def);
  if (!links) {
    links = new Set(
      (def.roads?.ways ?? []).flatMap((way) =>
        way.slice(1).flatMap(([column, row], index) => {
          const [before = [column, row]] = [way[index]];
          const [a, b] = [fromOffset(...before), fromOffset(column, row)];
          return [link(a, b), link(b, a)];
        }),
      ),
    );
    roads.set(def, links);
  }
  return links.has(link(from, to));
}

/** What an army has left, in half steps: everything is counted in whole numbers. */
export const halvesOf = ({ moves, half }: Pick<Band, "moves" | "half">): number => 2 * moves + (half ? 1 : 0);
export const leftOver = (halves: number): Required<Pick<Band, "moves" | "half">> => ({
  moves: Math.floor(halves / 2),
  half: halves % 2 === 1,
});

/** The people in whose colours a place stands that belongs to the player. */
export const ownerOf = ({ owners, settlements }: RealmState, place: string): string =>
  owners?.[place] ?? settlements[0]?.faction ?? "";

export const spotOf = ({ column, row }: { readonly column: number; readonly row: number }): Hex =>
  fromOffset(column, row);

export function structureOf(def: RealmDef, id: string): StructureDef {
  const found = def.structures.find((structure) => structure.id === id);
  if (!found) throw new Error(`Unknown structure "${id}"`);
  return found;
}

export const bandOf = ({ bands }: RealmState, person: string): Band | null =>
  bands.find((band) => band.person === person) ?? null;

export const settlementOn = ({ settlements }: RealmState, hex: Hex): Settlement | null =>
  settlements.find((one) => sameHex(one.hex, hex)) ?? null;

export const placeOn = ({ places }: RealmDef, hex: Hex): PlaceDef | null =>
  places.find((place) => sameHex(spotOf(place), hex)) ?? null;

/** A settlement whose people have to be won over first. */
export const hostOn = (def: RealmDef, state: RealmState, hex: Hex): SettlementDef | null =>
  def.settlements.find((one) => sameHex(spotOf(one), hex) && !settlementOn(state, hex)) ?? null;

/** Who has to be beaten to have the place. Null: nobody. */
export function guardsOf(def: RealmDef, state: RealmState, { id, guards }: PlaceDef): GuardsDef | null {
  if (state.raided.includes(id)) return def.raids.find(({ place }) => place === id)?.guards ?? null;
  return state.held.includes(id) ? null : (guards ?? null);
}

/** Whether nobody can walk in there without a battle. */
export function isGuarded(def: RealmDef, state: RealmState, hex: Hex): boolean {
  const place = placeOn(def, hex);
  return hostOn(def, state, hex) !== null || (place !== null && guardsOf(def, state, place) !== null);
}

/** Whether somebody there can be fought: whoever lives there and has an errand only waits until it is done. */
export const isFoe = (def: RealmDef, state: RealmState, hex: Hex): boolean =>
  isGuarded(def, state, hex) && hostOn(def, state, hex)?.errand === undefined;

/** Theirs from the beginning. */
export const isHome = ({ visit, errand }: SettlementDef): boolean =>
  visit === undefined && errand === undefined;

export const ownOf = ({ id, faction, slots, built, ...at }: SettlementDef): Settlement => ({
  ...{ id, faction, slots, built, hex: spotOf(at), site: null },
});

/** Everybody whose errand is done joins, unless somebody has founded something else there. */
export function welcome(def: RealmDef, state: RealmState): RealmState {
  const joined = def.settlements.filter(
    ({ id, errand, ...at }) =>
      errand !== undefined &&
      state.held.includes(errand) &&
      !state.settlements.some((one) => one.id === id || sameHex(one.hex, spotOf(at))),
  );
  return joined.length > 0 ? { ...state, settlements: [...state.settlements, ...joined.map(ownOf)] } : state;
}

/** Whether the enemy is there. */
export const isDue = (def: RealmDef, state: Pick<RealmState, "round">): boolean => state.round > def.rounds;

export const isExplored = ({ explored }: RealmState, hex: Hex): boolean => explored.includes(hexKey(hex));

/** What can be seen from there from now on. */
export function explore(def: RealmDef, state: RealmState, from: readonly Hex[]): RealmState {
  const known = new Set(state.explored);
  for (const [key, { hex }] of landOf(def))
    if (from.some((one) => distance(one, hex) <= def.sight)) known.add(key);
  // Whoever wants to be rid of somebody says where they are
  for (const { errand, ...at } of def.settlements) {
    const place = known.has(hexKey(spotOf(at))) && def.places.find(({ id }) => id === errand);
    if (place) known.add(hexKey(spotOf(place)));
  }
  return known.size === state.explored.length ? state : { ...state, explored: [...known] };
}

export const changeBand = (state: RealmState, person: string, change: Partial<Band>): RealmState => ({
  ...state,
  bands: state.bands.map((band) => (band.person === person ? { ...band, ...change } : band)),
});

export const canPay = (purse: Amounts, cost: Amounts): boolean =>
  Object.entries(cost).every(([id, amount]) => (purse[id] ?? 0) >= amount);

/** `sign` -1: they are paid. */
export function earn(state: RealmState, amounts: Amounts, sign: 1 | -1 = 1): RealmState {
  const purse = { ...state.purse };
  for (const [id, amount] of Object.entries(amounts)) purse[id] = (purse[id] ?? 0) + sign * amount;
  return { ...state, purse };
}

/** What comes in each round. */
export function incomeOf(def: RealmDef, { held, raided, settlements }: RealmState): Amounts {
  const sum: Record<string, number> = Object.fromEntries(Object.keys(def.purse).map((id) => [id, 0]));
  const all = [
    ...def.places
      .filter(({ id }) => held.includes(id) && !raided.includes(id))
      .map(({ income }) => income ?? {}),
    ...settlements.flatMap(({ built }) => built.map((id) => structureOf(def, id).income ?? {})),
  ];
  for (const amounts of all)
    for (const [id, amount] of Object.entries(amounts)) sum[id] = (sum[id] ?? 0) + amount;
  return sum;
}

export const fresh = (rules: Rules, unit: string): BandSquad => ({
  unit,
  health: unitDef(rules, unit).health,
});

export const healed = (rules: Rules, squad: BandSquad, percent: number): BandSquad => {
  const { unit, health } = squad;
  const full = unitDef(rules, unit).health;
  return { ...squad, health: Math.min(full, health + Math.ceil((full * percent) / 100)) };
};
