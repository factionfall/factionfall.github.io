// An act of a campaign in which armies are raised: a map with settlements, mines and enemies, and so many rounds until somebody comes.
// Without any rule (core/realm/). Its texts are in the pack, see `campaignKeys` in scripts/lib/campaign-checks.mjs.
import type { Amounts, MapDef } from "./types.ts";

// Texts "act.<act>.goal" with {count}: what comes in so many rounds, and "act.<act>.last" for the last one
export type RealmDef = {
  // After so many rounds the enemy is there
  readonly rounds: number;
  // Chapters of the act that come then, one after the other. All others are visits: they wait at a settlement (`visit`)
  readonly columns: readonly string[];
  // Ids of terrain, all of them at height 0
  readonly map: Pick<MapDef, "legend" | "rows">;
  // Between two hexes that follow each other on a way a step costs half, whatever grows there. `like`: the terrain it looks like
  readonly roads?: {
    readonly like: string;
    readonly ways: readonly (readonly (readonly [column: number, row: number])[])[];
  };
  // How far an army sees, and how far it gets in a round
  readonly sight: number;
  readonly march: number;
  // Squads in an army, with its leader
  readonly most: number;
  // After so many victories a squad can rise without paying and without a teacher. Missing: never
  readonly proven?: number;
  // Percent of full health in the morning: in an own settlement, and anywhere else
  readonly rest: { readonly home: number; readonly field: number };
  // To begin with. Everything that is paid with is named here
  readonly purse: Amounts;
  // One army of each people at most. `people`: whom each of them hires first, who also joins when an army is too small to go on
  readonly bands: readonly RealmBandDef[];
  readonly people: Readonly<Record<string, string>>;
  readonly settlements: readonly SettlementDef[];
  readonly places: readonly PlaceDef[];
  readonly structures: readonly StructureDef[];
  // A new settlement of the army's own people, at least `apart` steps from every other one. Texts "settlement.new.<faction>"
  readonly founding: { readonly cost: Amounts; readonly slots: number; readonly apart: number };
  // The enemy takes places back, unless an army stands there or next to it
  readonly raids: readonly { readonly round: number; readonly place: string; readonly guards: GuardsDef }[];
};
// `person`: who leads it, by CampaignDef.people. Everybody in it is of that faction
export type RealmBandDef = {
  readonly person: string;
  readonly units: readonly string[];
};
// Text "settlement.<id>"
export type SettlementDef = {
  readonly id: string;
  readonly faction: string;
  readonly column: number;
  readonly row: number;
  // How many structures fit in
  readonly slots: number;
  readonly built: readonly string[];
  // The chapter that has to be won here first. Missing: it belongs to the player from the beginning
  readonly visit?: string;
  // Who joins then
  readonly band?: RealmBandDef;
  // Instead of `visit`: the place that has to be taken first, because whoever sits there troubles them. As soon as it is, they join. Where
  // it is they tell whoever sees them. Text "settlement.<id>.errand"
  readonly errand?: string;
};
// Text "place.<id>"
export type PlaceDef = {
  readonly id: string;
  readonly look: "mine" | "sawmill" | "store" | "camp";
  readonly column: number;
  readonly row: number;
  // Each round, for whoever holds it
  readonly income?: Amounts;
  // Once. With guards: what they own
  readonly gain?: Amounts;
  readonly guards?: GuardsDef;
};
export type GuardsDef = {
  readonly faction: string;
  readonly map: string;
  readonly units: readonly string[];
  // As in `ChapterDef`
  readonly boss?: true;
};
// Texts "structure.<id>" and "structure.<id>.about". Each once in a settlement
export type StructureDef = {
  readonly id: string;
  readonly cost: Amounts;
  // Mornings until it stands
  readonly rounds: number;
  // By people: who can be hired, each for `price`
  readonly hires?: Readonly<Record<string, readonly string[]>>;
  readonly price?: Amounts;
  // By the rank they rise to, from the second on: squads can become what `evolves` of their unit says
  readonly trains?: readonly Amounts[];
  readonly income?: Amounts;
  // Percent of full health in the morning, on top of `rest`
  readonly heals?: number;
  // One fewer in every column of the enemy
  readonly wards?: true;
};
