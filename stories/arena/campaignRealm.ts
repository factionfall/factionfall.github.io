// The map of the second act: twenty rounds until the king's army is there. Why it is like this: docs/stories/arena-campaign.md, §3.
// Measured with `npm run realm`.
import type { ChapterDef, PersonDef } from "../../src/story/campaign.ts";
import type { RealmDef, StructureDef } from "../../src/story/realm.ts";
import type { MapDef } from "../../src/story/types.ts";
import { at, by, outcasts, rowsOf, said } from "./campaignParts.ts";

/** The king's men. Not `humans`: those can stand on the other side now. */
export const crown = "kings-men";

/** Of every people, and of none any more. */
export const robbers = "robbers";

export const realmMaps = [
  // A hollow in the woods with a fence around the loot. Whoever sits here likes to be left alone
  {
    id: "robbers-hollow",
    legend: { g: "grass", t: "thicket", m: "mud" },
    rows: [
      "g0 g0 t0 g0 g0 g0 g0 t0 t0 g0 g0 g0",
      "g0 g0 g0 g0 g0 t0 g0 g0 g0 g1 g0 g0",
      "g0 g0 g0 m0 g0 g0 g0 g0 g0 g1 g1 g0",
      "g0 g0 g0 m0 m0 g0 g0 g0 g0 g0 g1 g0",
      "g0 g0 g0 g0 m0 g0 g0 g0 g0 g1 g1 g0",
      "g0 t0 g0 g0 g0 t0 g0 g0 g0 g1 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 t0 t0 g0 g0 g0",
    ],
    obstacles: [
      { obstacle: "palisade", column: 7, row: 2 },
      { obstacle: "palisade", column: 7, row: 4 },
      { obstacle: "crates", column: 8, row: 3 },
      { obstacle: "barrel", column: 6, row: 1 },
      { obstacle: "barrel", column: 6, row: 5 },
    ],
  },
  {
    id: "timber-yard",
    legend: { g: "grass", t: "thicket", m: "mud" },
    rows: [
      "g0 g0 g0 t0 g0 g0 g0 g0 t0 g0 g0 g0",
      "g0 g0 g0 g0 g0 m0 g0 g0 g0 g0 g0 g0",
      "g0 g0 t0 g0 g0 g0 g0 t0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 m0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 t0 g0 g0 g0 g0 t0 g0 g0",
      "g0 g0 g0 g0 g0 g0 m0 g0 g0 g0 g0 g0",
      "g0 g0 g0 t0 g0 g0 g0 g0 t0 g0 g0 g0",
    ],
    obstacles: [
      { obstacle: "crates", column: 5, row: 2 },
      { obstacle: "crates", column: 6, row: 4 },
      { obstacle: "barrel", column: 5, row: 4 },
      { obstacle: "barrel", column: 6, row: 2 },
    ],
  },
  {
    id: "ore-pit",
    legend: { f: "flagstone", r: "rubble", c: "cart-rails", x: "abyss" },
    rows: [
      "f0 f0 f0 f0 r0 c0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 c0 f0 r0 f0 f0 f0 f0",
      "f0 f0 r0 f0 f0 c0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 c0 f0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 c0 f0 f0 f0 r0 f0 f0",
      "f0 f0 f0 f0 r0 c0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 c0 f0 r0 f0 f0 f0 f0",
    ],
    obstacles: [
      { obstacle: "mine-cart", column: 5, row: 1 },
      { obstacle: "wall", column: 3, row: 2 },
      { obstacle: "wall", column: 8, row: 4 },
      { obstacle: "barrel", column: 7, row: 2 },
    ],
  },
  // Wide and nearly empty: this is where riders are fast
  {
    id: "dusty-road",
    legend: { d: "sand", u: "dunes", x: "abyss", p: "spikes" },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 u0 d0 d0 d0 d0 u0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 p0 d0 d0 p0 d0 d0 d0 d0 d0",
      "d0 d0 d0 u0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 u0 d0 d0 d0",
      "d0 d0 d0 d0 d0 p0 d0 d0 p0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 u0 d0 d0 d0 d0 u0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
    ],
    obstacles: [
      { obstacle: "barrel", column: 7, row: 2 },
      { obstacle: "barrel", column: 6, row: 5 },
      { obstacle: "wall", column: 4, row: 3 },
      { obstacle: "wall", column: 9, row: 4 },
    ],
  },
  {
    id: "mill-field",
    legend: { h: "heath", t: "thicket", m: "mud" },
    rows: [
      "h0 h0 h0 h0 h0 t0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 t0 h0 h0 h0 h0",
      "h0 h0 h1 h0 h0 h0 m0 h0 h0 h0 h1 h0 h0",
      "h0 h0 h1 h1 h0 h0 m0 m0 h0 h1 h1 h0 h0",
      "h0 h0 h1 h0 h0 h0 m0 h0 h0 h0 h1 h0 h0",
      "h0 h0 h0 h0 t0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 t0 h0 h0 h0 h0 h0",
    ],
    obstacles: [
      ...rowsOf("palisade", 4, [2, 4]),
      ...rowsOf("palisade", 8, [2, 4]),
      { obstacle: "barrel", column: 6, row: 1 },
      { obstacle: "barrel", column: 6, row: 5 },
    ],
  },
] satisfies MapDef[];

export const realmPeople = [
  { id: "marshal", faction: crown, unit: "humans.champion.2" },
] satisfies PersonDef[];

/** The roles of `armies`, in the same order for each people: line, shooters, casters, and those who are worth more. */
const hires = (
  ...names: readonly [string, string, string, string, string, string]
): Record<string, string[]> =>
  Object.fromEntries(
    ["humans", "orcs", "darkelves", "demons", "dwarves", "necromancers"].map((people, index) => [
      people,
      (names[index] ?? "").split(" ").map((unit) => `${people}.${unit}`),
    ]),
  );

/** A way, hex by hex: "column,row column,row". */
const way = (spots: string): [number, number][] =>
  spots.split(" ").map((spot) => {
    const [column = 0, row = 0] = spot.split(",").map(Number);
    return [column, row];
  });

/** As many as fit into a town. A village has to choose. */
const structures = [
  {
    ...{ id: "barracks", cost: { timber: 6 }, rounds: 1, price: { ore: 2 } },
    hires: hires(
      "swordsman guard",
      "brawler basher",
      "blade warden",
      "imp horned",
      "axeman shieldbearer",
      "skeleton boneguard",
    ),
  },
  {
    ...{ id: "shooting-range", cost: { timber: 8, ore: 2 }, rounds: 1, price: { timber: 2, ore: 1 } },
    hires: hires(
      "crossbow grenadier",
      "thrower hurler",
      "archer nighthunter",
      "spitter warlock",
      "marksman cannoneer",
      "archer plague",
    ),
  },
  {
    ...{ id: "shrine", cost: { timber: 6, ore: 5 }, rounds: 1, price: { timber: 1, ore: 3 } },
    hires: hires(
      "priest archmage",
      "shaman brewer",
      "witch weaver",
      "tormentor bloodpriest",
      "runesmith bombardier",
      "caller lich",
    ),
  },
  {
    ...{ id: "great-hall", cost: { timber: 10, ore: 8 }, rounds: 2, price: { timber: 2, ore: 5 } },
    hires: hires(
      "lancer champion goliath",
      "hunter berserker troll",
      "knifer assassin obsidian",
      "lasher fiend behemoth",
      "hammerer hookman golem",
      "wraith reaper bonegiant",
    ),
  },
  { id: "training-yard", cost: { timber: 6, ore: 8 }, rounds: 2, trains: [{ ore: 4 }, { ore: 8 }] },
  { id: "storehouse", cost: { timber: 8 }, rounds: 1, income: { timber: 2, ore: 1 } },
  { id: "infirmary", cost: { timber: 8, ore: 2 }, rounds: 1, heals: 66 },
  { id: "high-wall", cost: { timber: 14, ore: 12 }, rounds: 3, wards: true },
] satisfies StructureDef[];

const kingsMen = (map: string, ...units: readonly string[]) => ({
  ...{ faction: crown, map },
  units: units.map((unit) => `humans.${unit}`),
});
/** Runaways of every people. What they own they have taken from others. */
const gang = (map: string, ...units: readonly string[]) => ({ faction: robbers, map, units });
/** Since the seals are full some of the dead walk about, and nobody has called them. */
const strayDead = (map: string, ...units: readonly string[]) => ({
  ...{ faction: "necromancers", map },
  units: units.map((unit) => `necromancers.${unit}`),
});

export const twentyRounds = {
  rounds: 20,
  columns: ["king-riders", "king-marshal", "not-one"],
  // g meadow, t forest, h hills, s snow, m moor, d desert, e heath, a ash, f road and bridges, w the river
  map: {
    legend: {
      g: "grass",
      t: "thicket",
      h: "rubble",
      s: "snow",
      m: "moss",
      d: "sand",
      e: "heath",
      a: "ash",
      f: "flagstone",
      w: "deep-water",
    },
    rows: [
      "s0 s0 h0 h0 s0 s0 h0 w0 h0 s0 s0 h0 h0",
      "s0 h0 h0 s0 s0 s0 h0 w0 s0 h0 s0 f0 h0",
      "h0 h0 s0 f0 h0 g0 g0 w0 g0 t0 h0 f0 h0",
      "g0 h0 g0 g0 g0 t0 g0 f0 g0 t0 g0 f0 g0",
      "h0 g0 g0 t0 t0 g0 t0 w0 m0 m0 g0 d0 d0",
      "g0 t0 g0 t0 g0 g0 g0 w0 m0 m0 m0 d0 d0",
      "g0 t0 t0 g0 g0 g0 f0 f0 m0 m0 m0 d0 d0",
      "g0 t0 g0 e0 e0 g0 g0 w0 t0 t0 g0 g0 d0",
      "g0 g0 f0 g0 e0 h0 g0 w0 g0 t0 a0 a0 h0",
      "t0 g0 g0 g0 f0 g0 g0 f0 a0 a0 a0 h0 h0",
      "t0 t0 g0 g0 g0 g0 g0 w0 g0 a0 a0 h0 h0",
    ],
  },
  // From the well to every people, over the three bridges
  roads: {
    like: "mud",
    ways: [
      way("2,8 2,9 3,9 4,9 5,9 6,9 7,9 8,9 9,9"),
      way("2,8 2,7 3,6 4,6 5,6 6,6 7,6 8,6 8,5 9,5 10,5 11,5 12,5"),
      way("6,6 5,5 5,4 4,3 3,3 3,2"),
      way("4,3 5,3 6,3 7,3 8,3 9,2 10,2 11,2 11,1"),
      way("11,2 11,3 11,4 11,5"),
    ],
  },
  sight: 2,
  march: 4,
  most: 6,
  rest: { home: 34, field: 10 },
  purse: { timber: 16, ore: 10 },
  bands: [
    { person: "hedda", units: ["humans.swordsman", "humans.swordsman", "humans.crossbow", "humans.priest"] },
    { person: "tarka", units: ["orcs.brawler", "orcs.brawler", "orcs.thrower", "orcs.hunter"] },
  ],
  people: {
    humans: "humans.swordsman",
    orcs: "orcs.brawler",
    darkelves: "darkelves.blade",
    demons: "demons.imp",
    dwarves: "dwarves.axeman",
    necromancers: "necromancers.skeleton",
  },
  settlements: [
    { id: "well-town", faction: "humans", column: 2, row: 8, slots: 8, built: [] },
    { id: "goat-village", faction: "orcs", column: 4, row: 9, slots: 3, built: [] },
    {
      ...{ id: "clan-village", faction: "orcs", column: 6, row: 6, slots: 3 },
      ...{ built: ["great-hall"], visit: "red-banner" },
    },
    {
      ...{ id: "mountain-town", faction: "dwarves", column: 3, row: 2, slots: 8 },
      ...{ built: ["barracks"], visit: "hot-stone" },
      band: {
        person: "dagna",
        units: ["dwarves.shieldbearer", "dwarves.axeman", "dwarves.marksman", "dwarves.hammerer"],
      },
    },
    {
      ...{ id: "moor-village", faction: "darkelves", column: 9, row: 5, slots: 3 },
      ...{ built: ["barracks"], visit: "last-witness" },
      band: {
        person: "vesh",
        units: ["darkelves.warden", "darkelves.blade", "darkelves.archer", "darkelves.witch"],
      },
    },
    {
      ...{ id: "geyser-village", faction: "demons", column: 12, row: 5, slots: 3 },
      ...{ built: ["barracks"], visit: "small-print" },
      band: {
        person: "clause",
        units: ["demons.horned", "demons.imp", "demons.spitter", "demons.tormentor"],
      },
    },
    {
      ...{ id: "grove-village", faction: "necromancers", column: 9, row: 9, slots: 3 },
      ...{ built: ["barracks"], visit: "three-rings" },
      band: {
        person: "ossip",
        units: [
          "necromancers.boneguard",
          "necromancers.skeleton",
          "necromancers.archer",
          "necromancers.wraith",
        ],
      },
    },
    // Two villages that want to be rid of somebody first
    {
      ...{ id: "charcoal-hamlet", faction: "humans", column: 1, row: 4, slots: 3 },
      ...{ built: ["storehouse"], errand: "forest-robbers" },
    },
    {
      ...{ id: "tent-hamlet", faction: "orcs", column: 10, row: 7, slots: 3 },
      ...{ built: ["barracks"], errand: "desert-robbers" },
    },
    {
      ...{ id: "castle-town", faction: "humans", column: 11, row: 1, slots: 8 },
      ...{ built: ["barracks", "shooting-range"], visit: "empty-chair" },
    },
  ],
  places: [
    { id: "old-sawmill", look: "sawmill", column: 1, row: 6, income: { timber: 4 } },
    {
      ...{ id: "heath-mine", look: "mine", column: 5, row: 8, income: { ore: 4 } },
      guards: kingsMen("ore-pit", "swordsman", "swordsman", "crossbow"),
    },
    {
      ...{ id: "forest-sawmill", look: "sawmill", column: 8, row: 7, income: { timber: 5 } },
      guards: kingsMen("timber-yard", "guard", "swordsman", "crossbow", "crossbow"),
    },
    {
      ...{ id: "snow-mine", look: "mine", column: 6, row: 1, income: { ore: 5 } },
      guards: strayDead("ore-pit", "skeleton", "skeleton", "boneguard", "archer"),
    },
    {
      ...{ id: "north-sawmill", look: "sawmill", column: 9, row: 3, income: { timber: 5 } },
      guards: kingsMen("timber-yard", "guard", "swordsman", "swordsman", "crossbow", "priest"),
    },
    {
      ...{ id: "ash-mine", look: "mine", column: 12, row: 8, income: { ore: 6 } },
      guards: strayDead("ore-pit", "skeleton", "skeleton", "reaper", "archer", "wraith"),
    },
    {
      ...{ id: "forest-robbers", look: "camp", column: 3, row: 5, gain: { timber: 4, ore: 4 } },
      guards: gang("robbers-hollow", "humans.swordsman", "orcs.brawler", "orcs.thrower"),
    },
    {
      ...{ id: "hill-robbers", look: "camp", column: 1, row: 1, gain: { timber: 8, ore: 8 } },
      guards: gang("robbers-hollow", "dwarves.axeman", "orcs.basher", "humans.crossbow", "darkelves.archer"),
    },
    {
      ...{ id: "desert-robbers", look: "camp", column: 12, row: 6, gain: { ore: 10 } },
      guards: gang("dusty-road", "orcs.hunter", "humans.lancer", "darkelves.blade", "orcs.thrower"),
    },
    {
      ...{ id: "snow-robbers", look: "camp", column: 9, row: 0, gain: { timber: 6, ore: 14 } },
      guards: gang(
        "robbers-hollow",
        ...["humans.guard", "dwarves.shieldbearer", "orcs.brawler", "darkelves.witch", "dwarves.marksman"],
      ),
    },
    { id: "lost-cart", look: "store", column: 5, row: 4, gain: { timber: 4, ore: 4 } },
    { id: "ruined-tower", look: "store", column: 0, row: 3, gain: { ore: 8 } },
    { id: "raft-landing", look: "store", column: 6, row: 10, gain: { timber: 8 } },
    { id: "toll-house", look: "store", column: 12, row: 3, gain: { timber: 6, ore: 8 } },
  ],
  structures,
  founding: { cost: { timber: 10, ore: 4 }, slots: 3, apart: 3 },
  raids: [
    { round: 8, place: "old-sawmill", guards: kingsMen("timber-yard", "lancer", "swordsman", "crossbow") },
    {
      ...{ round: 13, place: "heath-mine" },
      guards: kingsMen("ore-pit", "guard", "swordsman", "lancer", "crossbow"),
    },
    {
      ...{ round: 17, place: "forest-sawmill" },
      guards: kingsMen("timber-yard", "champion", "lancer", "crossbow", "priest"),
    },
  ],
} satisfies RealmDef;

/** Where an army stands: three in front, two behind them, one at the back. */
const ranksOf = (column: number, row: number) => [
  at("humans.swordsman", column + 2, row),
  at("humans.swordsman", column + 2, row - 1),
  at("humans.swordsman", column + 2, row + 1),
  at("humans.crossbow", column + 1, row - 1),
  at("humans.crossbow", column + 1, row + 1),
  at("humans.priest", column, row),
];

/** The first two columns of the king. The third is `not-one` in campaignEnd.ts. */
export const kingsColumns = [
  {
    id: "king-riders",
    band: true,
    before: said(null, "vesh", "tarka", "hedda"),
    after: said("tarka", "vesh"),
    battle: {
      map: "dusty-road",
      attacker: { faction: outcasts, squads: ranksOf(0, 3) },
      defender: {
        faction: crown,
        squads: [
          at("humans.champion", 11, 3),
          at("humans.lancer.2", 11, 1),
          at("humans.lancer", 11, 5),
          at("humans.swordsman", 11, 4),
          at("humans.crossbow", 12, 2),
          at("humans.priest", 12, 4),
          at("humans.lancer", 11, 6),
        ],
      },
    },
  },
  // Whoever strikes at the marshal alone leaves everybody else standing
  {
    id: "king-marshal",
    band: true,
    before: said(null, "marshal", "hedda", "clause", "marshal"),
    after: said("marshal", "hedda", "ossip"),
    fire: said("ossip", "clause", "ossip", "hedda"),
    remarks: [{ round: 3, who: "marshal" }],
    battle: {
      map: "mill-field",
      captains: { shield: 12 },
      attacker: { faction: outcasts, squads: ranksOf(0, 3) },
      defender: {
        faction: crown,
        squads: [
          by("marshal", "humans.champion.2", 10, 3),
          at("humans.guard", 9, 2),
          at("humans.guard", 9, 4),
          at("humans.swordsman", 9, 3),
          at("humans.crossbow", 11, 2),
          at("humans.grenadier", 11, 4),
          at("humans.priest", 11, 3),
        ],
      },
    },
  },
] satisfies ChapterDef[];
