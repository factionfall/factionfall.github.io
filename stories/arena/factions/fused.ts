// Those who two others have become (arenas.ts, `merges`). Nobody can recruit them. Everywhere the same roles with the same gift, so
// that whoever knows one faction knows what is coming; what else they can do, they have from whoever has merged:
//   herald   rouses others     from a caster or specialist
//   bulwark  wards off hits    from a guard or colossus
//   striker  gathers force     from a fighter or shooter
// Two of those become a legend with the gifts of both, and two legends a titan with all three. Each tier is a star and one more
// thing that they can do: masters two, legends three, a titan four.
import type { UnitAbilityDef, UnitDef } from "../../../src/story/types.ts";

export const FACTIONS = ["humans", "orcs", "darkelves", "demons", "dwarves", "necromancers"] as const;
type Faction = (typeof FACTIONS)[number];

/** What sets the factions apart: percent of health and attack, and on top of the other values. */
type People = Pick<UnitDef, "fervour"> & {
  readonly health: number;
  readonly attack: number;
  readonly armour?: number;
  readonly speed?: number;
  readonly initiative?: number;
  /** What its casters do, and what its guards do. */
  readonly magic: UnitAbilityDef;
  readonly force: UnitAbilityDef;
};
/** Of all orcs, their leader included. */
export const rage = { fervour: { each: 4, most: 20 } } satisfies Partial<UnitDef>;

const PEOPLES: Record<Faction, People> = {
  humans: {
    ...{ health: 100, attack: 100 },
    magic: { use: "heal", range: 2, amount: 14 },
    force: { use: "push", range: 1, distance: 2, reload: 1 },
  },
  orcs: {
    ...{ health: 108, attack: 112, armour: -1, ...rage },
    magic: { use: "poison", range: 3, amount: 5, turns: 3 },
    force: { use: "push", range: 1, distance: 3, reload: 2 },
  },
  darkelves: {
    ...{ health: 88, attack: 104, armour: -1, initiative: 4 },
    magic: { use: "push", range: 3, distance: 2, reload: 1 },
    force: { use: "pull", range: 3, distance: 2, reload: 1 },
  },
  demons: {
    ...{ health: 98, attack: 106 },
    magic: { use: "pull", range: 4, distance: 3, reload: 1 },
    force: { use: "push", range: 1, distance: 2, reload: 1 },
  },
  dwarves: {
    ...{ health: 108, attack: 94, armour: 1, initiative: -3 },
    magic: { use: "shield", range: 3, amount: 14, reload: 1 },
    force: { use: "raise", obstacle: "rocks", range: 3, spread: 1, rounds: 1, reload: 2 },
  },
  necromancers: {
    ...{ health: 100, attack: 102 },
    magic: { use: "poison", range: 3, amount: 6, turns: 2 },
    force: { use: "push", range: 1, distance: 2, reload: 1 },
  },
};

type Values = Pick<UnitDef, "health" | "attack" | "armour" | "speed" | "initiative" | "range">;
type Role = Values &
  Pick<UnitDef, "charge" | "steady"> & {
    readonly end: string;
    readonly tier: number;
    /** Everything that went into one: prices of recruiting and rising, and of every merging. For free armies and refunds. */
    readonly worth: number;
    readonly gifts: readonly UnitAbilityDef[];
    /** Besides the gifts, from its people. */
    readonly also?: "magic" | "force";
  };

const rouse: UnitAbilityDef = { use: "rouse", range: 3, percent: 100, reload: 1 };
const ward: UnitAbilityDef = { use: "ward", range: 1, hits: 3, reload: 8 };

/** In the order of their roles, after those that can be recruited. */
const ROLES: readonly Role[] = [
  {
    ...{
      end: "herald",
      tier: 1,
      worth: 20,
      health: 56,
      attack: 13,
      armour: 2,
      speed: 3,
      initiative: 8,
      range: 3,
    },
    ...{ gifts: [rouse], also: "magic" },
  },
  {
    ...{
      end: "bulwark",
      tier: 1,
      worth: 20,
      health: 76,
      attack: 13,
      armour: 4,
      speed: 3,
      initiative: 5,
      range: 1,
    },
    ...{ gifts: [ward], also: "force" },
  },
  {
    ...{
      end: "striker",
      tier: 1,
      worth: 20,
      health: 62,
      attack: 15,
      armour: 3,
      speed: 4,
      initiative: 9,
      range: 2,
    },
    ...{ gifts: [], also: "force", charge: { turns: 3, percent: 200 } },
  },
  {
    ...{
      end: "guardian",
      tier: 2,
      worth: 54,
      health: 112,
      attack: 18,
      armour: 4,
      speed: 3,
      initiative: 7,
      range: 2,
    },
    ...{ gifts: [rouse, { ...ward, range: 2 }], also: "magic" },
  },
  {
    ...{
      end: "marshal",
      tier: 2,
      worth: 54,
      health: 98,
      attack: 21,
      armour: 3,
      speed: 4,
      initiative: 10,
      range: 2,
    },
    ...{ gifts: [rouse], also: "magic", charge: { turns: 3, percent: 200 } },
  },
  {
    ...{
      end: "conqueror",
      tier: 2,
      worth: 54,
      health: 118,
      attack: 21,
      armour: 5,
      speed: 3,
      initiative: 6,
      range: 1,
    },
    ...{ gifts: [ward], also: "force", charge: { turns: 3, percent: 200 } },
  },
  {
    ...{
      end: "titan",
      tier: 3,
      worth: 138,
      health: 190,
      attack: 30,
      armour: 6,
      speed: 3,
      initiative: 8,
      range: 2,
    },
    ...{ gifts: [rouse, { ...ward, range: 2 }], charge: { turns: 2, percent: 200 }, steady: true },
  },
];

function unitsOf(faction: Faction): readonly UnitDef[] {
  const { health, attack, armour = 0, speed = 0, initiative = 0, ...people } = PEOPLES[faction];
  const part = (value: number, percent: number) => Math.round((value * percent) / 100);
  return ROLES.map(({ end, worth, gifts, also, ...values }) => {
    const abilities = [...gifts, ...(also ? [people[also]] : [])];
    return {
      ...values,
      id: `${faction}.${end}`,
      health: part(values.health, health),
      attack: part(values.attack, attack),
      armour: values.armour + armour,
      speed: values.speed + speed,
      initiative: values.initiative + initiative,
      cost: { gems: worth },
      ...(people.fervour && { fervour: people.fervour }),
      ...(abilities.length > 0 && { abilities }),
    };
  });
}
export const fused: Readonly<Record<Faction, readonly UnitDef[]>> = {
  humans: unitsOf("humans"),
  orcs: unitsOf("orcs"),
  darkelves: unitsOf("darkelves"),
  demons: unitsOf("demons"),
  dwarves: unitsOf("dwarves"),
  necromancers: unitsOf("necromancers"),
};

/** Stars by the end of the id. */
export const tiers: ReadonlyMap<string, number> = new Map(ROLES.map(({ end, tier }) => [end, tier]));
