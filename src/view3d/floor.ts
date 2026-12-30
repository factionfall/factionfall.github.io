// Everything that lies still on a battlefield: the ground, and what is laid over it. Built anew whenever the ground changes.
import type { Group, Object3D } from "three";
import type { FieldMap } from "../core/map.ts";
import type { TerrainDef } from "../story/types.ts";
import { arrowsOf, type Flows, gustArrows } from "./currents.ts";
import { geysersOf } from "./geysers.ts";
import { groundOf, type Look } from "./ground.ts";
import { bridgesOf } from "./hanging.ts";
import { type Rafts, raftsOf } from "./rafts.ts";
import { railsOf, seesawsOf } from "./rails.ts";

/** Ids of the terrain that looks like more than its colour. */
export type Kinds = {
  /** Without a floor. */
  readonly chasms: ReadonlySet<string>;
  /** Nobody sees far there because of steam and not of darkness. */
  readonly steams: ReadonlySet<string>;
  /** Water that moves, and beds that will have some. */
  readonly flows: Flows;
  /** A cart follows them. */
  readonly rails: ReadonlySet<string>;
  /** Two of them belong together. */
  readonly seesaws: ReadonlySet<string>;
  /** Snow that can come down, and which way. */
  readonly slopes: Flows;
  /** Where they throw somebody. */
  readonly geysers: Flows;
  /** Planks and ropes over a chasm. */
  readonly hanging: ReadonlySet<string>;
  /** Logs on deep water. */
  readonly rafts: Rafts;
};

export function kindsOf(terrain: readonly TerrainDef[]): Kinds {
  const idsOf = (is: (def: TerrainDef) => unknown) => new Set(terrain.filter(is).map(({ id }) => id));
  // Also those that are still dry: everybody has to see beforehand which way the water will go
  const wayOf = new Map(terrain.map(({ id, flows }) => [id, flows?.to]));
  const flows = new Map(
    terrain.flatMap(({ id, fills = id }) => {
      const to = wayOf.get(fills);
      return to === undefined ? [] : [[id, to]];
    }),
  );
  return {
    chasms: idsOf(({ chasm }) => chasm),
    steams: idsOf(({ steams }) => steams),
    flows,
    rails: idsOf(({ guides }) => guides),
    seesaws: idsOf(({ tosses }) => tosses),
    slopes: new Map(terrain.flatMap(({ id, slips }) => (slips ? [[id, slips.to]] : []))),
    geysers: new Map(terrain.flatMap(({ id, spouts }) => (spouts ? [[id, spouts.to]] : []))),
    hanging: idsOf(({ hangs }) => hangs),
    rafts: new Map(terrain.flatMap(({ id, floats }) => (floats ? [[id, floats]] : []))),
  };
}

/** How far deep water lies below its shores, in levels. */
const BANK = 0.35;
/** The name of what moves on it. */
export const AFLOAT = "afloat";

/** `gust`: where the wind blows to at the end of the round. Null: it is calm. */
export function floorOf(fields: FieldMap, look: Look, kinds: Kinds, gust: number | null): Group {
  const { chasms, flows, rails, seesaws, slopes, geysers, hanging, rafts } = kinds;
  // Whoever falls in is lost there too, but water can be seen
  const isWater = (terrain: string) => chasms.has(terrain) && look.terrain[terrain]?.shiny === true;
  const below: FieldMap = new Map(
    [...fields].map(([key, field]) => {
      const terrain = rafts.get(field.terrain)?.over ?? field.terrain;
      return [key, isWater(terrain) ? { ...field, terrain, height: field.height - BANK } : field];
    }),
  );
  const ground = groundOf(
    below,
    look,
    (terrain) => hanging.has(terrain) || (chasms.has(terrain) && !isWater(terrain)),
  );
  const afloat = raftsOf(fields, look, rafts);
  if (afloat) afloat.name = AFLOAT;
  const above: readonly (Object3D | null)[] = [
    arrowsOf(fields, look, new Map([...flows, ...slopes, ...geysers])),
    geysersOf(fields, look, geysers),
    railsOf(fields, rails),
    seesawsOf(fields, look, seesaws),
    bridgesOf(fields, look, hanging),
    afloat,
    gust === null ? null : gustArrows(fields, gust, chasms),
  ];
  for (const one of above) if (one) ground.add(one);
  return ground;
}
