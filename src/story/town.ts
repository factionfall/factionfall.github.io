// What a settlement looks like from the inside: its structures as things to tap, in the colours of its people. Painted by view3d/town.ts.
import type { Paint } from "./figure.ts";
import type { ThingDef } from "./model.ts";
import type { RealmDef } from "./realm.ts";
import type { Colour } from "./types.ts";

/** Percent of the ground: from the left, from the top. */
export type Spot = readonly [x: number, y: number];

export type BuildingLook = ThingDef & {
  // Where the middle of its foot stands
  readonly at: Spot;
  // Percent of its picture: where somebody can stand on it, and where smoke comes out
  readonly top: Spot;
  readonly smoke?: Spot;
};

export type TownLook = {
  // By id of the structure
  readonly buildings: Readonly<Record<string, BuildingLook>>;
  // `paint`: what becomes of the colours of the buildings. `monument` stands in the middle
  readonly peoples: Readonly<
    Record<string, { readonly paint: readonly (readonly [Colour, Paint])[]; readonly monument: ThingDef }>
  >;
  // Around whatever is being built
  readonly scaffold: ThingDef;
  // Belongs to nobody and stands somewhere else each round. `voice`: whose sound of SoundsLook.units. So many texts "pet.<number>"
  readonly pet: { readonly thing: ThingDef; readonly voice: string; readonly says: number };
  // Houses in the camp of a ladder: where somebody joins, and where there is something to carry. Missing = it is only a menu
  readonly camp?: { readonly recruit: string; readonly gear: string; readonly terrain: string };
  // So many texts "structure.<id>.said.<number>": what is called out of it
  readonly says: number;
  // How many hexes of ground, and the ways on it
  readonly ground: readonly [columns: number, rows: number];
  readonly roads: NonNullable<RealmDef["roads"]>;
};
