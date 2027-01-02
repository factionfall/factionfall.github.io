// The boards and the tournament. A board is drawn anew for each battle, the same for both sides; here stands what makes
// each place what it is. Nothing lies in the three columns where the armies stand, and kegs keep one more away.
import type { BoardDef, BoonDef, ItemDef, LadderDef, StampDef } from "../../src/story/types.ts";
import { bosses } from "./factions/bosses.ts";
import { names } from "./factions/names.ts";
import { armies } from "./factions/units.ts";

/** A hole four rows high, and a bridge of three hexes across it with a post at either end. */
const gorge: readonly StampDef[] = [
  ...[0, 1, 2].map((q) => ({ at: [q, 0] as const, terrain: "rope-bridge" })),
  ...[0, 1, 2].flatMap((q) => [
    { at: [q, -1] as const, terrain: "abyss" },
    { at: [q, 1] as const, terrain: "abyss" },
  ]),
  ...[1, 2].map((q) => ({ at: [q, -2] as const, terrain: "abyss" })),
  { at: [-1, 1], obstacle: "bridge-post" },
  { at: [3, -1], obstacle: "bridge-post" },
];

/** They take turns: while one is still, the other one boils. */
const springs: readonly StampDef[] = [
  { at: [0, 0], terrain: "geyser-east", turned: { terrain: "geyser-west" } },
  { at: [1, 0], terrain: "abyss" },
  { at: [-1, 2], terrain: "geyser-east-hot", turned: { terrain: "geyser-west-hot" } },
];

/** The raft starts at the shore of its own side and needs two rounds to the other one. What stands on it comes along. */
const pond: readonly StampDef[] = [
  ...[0, 1, 2, 3].map((q) => ({ at: [q + 1, -1] as const, terrain: "deep-water" })),
  ...[0, 1].flatMap((r) => [
    ...[0, 1].map((q) => ({
      ...{ at: [q, r] as const, terrain: "raft-east", turned: { terrain: "raft-west" } },
      ...(q === 1 && r === 0 && { obstacle: "barrel" }),
    })),
    ...[2, 3, 4, 5].map((q) => ({ at: [q, r] as const, terrain: "deep-water" })),
  ]),
];

/** The lamp shines over the first mirror to the edge. Turned, that one sends the light to the second, and that one over to the other side. */
const lamps: readonly StampDef[] = [
  { at: [0, 0], obstacle: "sun-lamp-east", turned: { obstacle: "sun-lamp-west" } },
  { at: [3, 0], obstacle: "mirror-up" },
  { at: [3, 3], obstacle: "mirror-down" },
];

/** The same, small enough for any place: for plans and laws. */
const footbridge: readonly StampDef[] = [
  ...[0, 1].flatMap((q) => [
    { at: [q, 0] as const, terrain: "rope-bridge" },
    { at: [q, -1] as const, terrain: "abyss" },
    { at: [q, 1] as const, terrain: "abyss" },
  ]),
  { at: [-1, 1], obstacle: "bridge-post" },
];
const pool: readonly StampDef[] = [0, 1].flatMap((r) => [
  { at: [0, r] as const, terrain: "raft-east", turned: { terrain: "raft-west" } },
  ...[1, 2].map((q) => ({ at: [q, r] as const, terrain: "deep-water" })),
]);
const lamp: readonly StampDef[] = [
  { at: [0, 0], obstacle: "sun-lamp-east", turned: { obstacle: "sun-lamp-west" } },
  { at: [2, 0], obstacle: "mirror-up" },
];
const vents: readonly StampDef[] = [
  { at: [0, 0], terrain: "geyser-east", turned: { terrain: "geyser-west" } },
  { at: [1, 0], terrain: "abyss" },
  { at: [0, 1], terrain: "geyser-east-hot", turned: { terrain: "geyser-west-hot" } },
];

export const boards = [
  // One against one: a keg within reach of both
  {
    id: "yard",
    ...{ columns: 9, rows: 6, loose: 4, ground: "grass" },
    features: [
      { obstacle: "barrel", count: [1, 1], columns: [4, 4] },
      { obstacle: "crates", count: [1, 2], columns: [3, 4] },
      { terrain: "mud", count: [0, 1], size: [2, 3], columns: [3, 4] },
    ],
  },
  // Chasms in the middle: whoever stands beside one can be pushed in
  {
    id: "brink",
    ...{ columns: 11, rows: 8, loose: 4, ground: "flagstone" },
    features: [
      { terrain: "abyss", count: [1, 2], size: [2, 3], columns: [4, 5] },
      { obstacle: "barrel", count: [1, 1], columns: [4, 5] },
      { obstacle: "crates", count: [0, 1], columns: [3, 5] },
      { terrain: "rubble", count: [0, 1], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Ice around holes: a short shove is enough, if somebody stands on the right side
  {
    id: "lake",
    ...{ columns: 12, rows: 8, loose: 2, ground: "snow" },
    features: [
      { terrain: "abyss", count: [1, 1], size: [1, 2], columns: [4, 5] },
      { terrain: "drifts", count: [1, 1], size: [2, 3], columns: [3, 5] },
      { terrain: "ice", count: [2, 3], size: [3, 5], columns: [3, 5] },
      { obstacle: "barrel", count: [1, 1], columns: [4, 5] },
      { obstacle: "crates", count: [0, 1], columns: [3, 5] },
    ],
  },
  // Walls against shooters, with kegs beside them
  {
    id: "ramparts",
    ...{ columns: 13, rows: 8, loose: 2, ground: "grass" },
    features: [
      { obstacle: "wall", count: [2, 3], size: [2, 2], columns: [3, 5], upright: true },
      { terrain: "grate", count: [1, 1], size: [2, 3], columns: [4, 6] },
      { obstacle: "thorn-post", count: [1, 1], columns: [4, 6] },
      { obstacle: "barrel", count: [1, 2], columns: [4, 6] },
      { terrain: "mud", count: [0, 1], size: [2, 4], columns: [4, 6] },
      { terrain: "spikes", count: [1, 2], size: [1, 2], columns: [4, 6] },
      { obstacle: "spike-lever", count: [1, 1], columns: [3, 5] },
    ],
  },
  // A chasm across the way, and a few places to cross it
  {
    id: "bridges",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { terrain: "abyss", count: [2, 3], size: [2, 3], columns: [5, 6], upright: true },
      { obstacle: "barrel", count: [1, 2], columns: [4, 6] },
      { obstacle: "crates", count: [0, 1], columns: [3, 5] },
      { terrain: "rubble", count: [0, 1], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Rotten planks over the deep: a good place for a moment. Who has to stand there twice?
  {
    id: "walkways",
    ...{ columns: 15, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { terrain: "planks", count: [2, 2], size: [3, 4], columns: [5, 7] },
      { terrain: "abyss", count: [1, 1], size: [1, 2], columns: [5, 7] },
      { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
      { obstacle: "crates", count: [1, 2], columns: [3, 5] },
      { terrain: "rubble", count: [0, 1], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Two pairs of gates, each from one half into the other: a short way for oneself, and one to send somebody away
  {
    id: "portals",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { terrain: "moon-gate", count: [1, 1], columns: [4, 5] },
      { terrain: "sun-gate", count: [1, 1], columns: [5, 6] },
      { terrain: "abyss", count: [1, 2], size: [2, 3], columns: [4, 6] },
      { obstacle: "wall", count: [1, 1], size: [2, 2], columns: [4, 6], upright: true },
      { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
      { terrain: "rubble", count: [0, 1], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Hills in the middle: from above everybody hits harder, but going up takes time, and there is room for few
  {
    id: "heights",
    ...{ columns: 14, rows: 8, loose: 4, ground: "moss" },
    features: [
      { terrain: "heath", height: 1, count: [1, 1], size: [5, 6], columns: [5, 6] },
      { terrain: "heath", height: 1, count: [1, 1], size: [2, 3], columns: [4, 5] },
      { terrain: "abyss", count: [0, 1], size: [1, 2], columns: [4, 6] },
      { obstacle: "barrel", count: [1, 2], columns: [4, 6] },
      { terrain: "thicket", count: [1, 1], size: [2, 2], columns: [3, 5] },
    ],
  },
  // Water that heals, in the middle between both: go there hurt, or keep the others away?
  {
    id: "springs",
    ...{ columns: 14, rows: 10, loose: 4, ground: "moss" },
    features: [
      { terrain: "spring", count: [2, 2], size: [2, 2], columns: [5, 6] },
      { terrain: "thicket", count: [1, 2], size: [2, 3], columns: [3, 6] },
      { obstacle: "wall", count: [1, 1], size: [2, 2], columns: [4, 5], upright: true },
      { obstacle: "barrel", count: [1, 2], columns: [4, 6] },
      { terrain: "abyss", count: [0, 1], size: [1, 2], columns: [4, 6] },
    ],
  },
  // A powder store: one keg sets off the next
  {
    id: "powder",
    ...{ columns: 15, rows: 10, loose: 4, ground: "ash" },
    features: [
      { obstacle: "barrel", count: [2, 3], size: [1, 2], columns: [4, 7] },
      { obstacle: "barrel", count: [1, 1], columns: [6, 7] },
      { obstacle: "crates", count: [3, 4], columns: [3, 7] },
      { obstacle: "palisade", count: [1, 1], size: [2, 2], columns: [3, 5], upright: true },
      { terrain: "cinders", count: [0, 1], size: [2, 4], columns: [4, 7] },
    ],
  },
  // Pillars and slow ground: long ways for fighters
  {
    id: "columns",
    ...{ columns: 16, rows: 10, loose: 4, ground: "sand" },
    features: [
      { obstacle: "wall", count: [1, 1], size: [2, 2], columns: [3, 5], upright: true },
      { obstacle: "pillar", count: [2, 3], columns: [4, 7] },
      { obstacle: "thorn-post", count: [2, 2], columns: [4, 7] },
      { obstacle: "barrel", count: [1, 1], columns: [5, 7] },
      { terrain: "dunes", count: [1, 2], size: [2, 4], columns: [5, 7] },
      { terrain: "spikes", count: [2, 2], size: [1, 3], columns: [4, 7] },
      { terrain: "grate", count: [1, 2], size: [2, 3], columns: [4, 7] },
      { obstacle: "spike-lever", count: [1, 1], columns: [3, 6] },
    ],
  },
  // A river that takes along whoever stays in it: a fast way for oneself, and a shove that goes on by itself
  {
    id: "rapids",
    ...{ columns: 15, rows: 10, loose: 4, ground: "moss" },
    features: [
      {
        terrain: "stream-up",
        turned: "stream-down",
        count: [2, 2],
        size: [3, 5],
        columns: [5, 7],
        upright: true,
      },
      { terrain: "stream-east", turned: "stream-west", count: [1, 1], size: [3, 4], columns: [4, 6] },
      { terrain: "abyss", count: [1, 2], size: [1, 2], columns: [5, 7] },
      { obstacle: "thorn-post", count: [1, 2], columns: [4, 7] },
      { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
      { terrain: "thicket", count: [0, 1], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Not about routing everybody: whoever has more in the circle of stones when a round ends gets a point
  {
    id: "stone-circle",
    ...{ columns: 14, rows: 10, loose: 4, ground: "grass" },
    circle: { points: 4 },
    features: [
      { obstacle: "pillar", count: [2, 3], columns: [4, 6] },
      { terrain: "rubble", count: [1, 2], size: [2, 3], columns: [3, 6] },
      { obstacle: "barrel", count: [1, 2], columns: [4, 6] },
      { obstacle: "crates", count: [0, 1], columns: [3, 5] },
    ],
  },
  // Three places to hold, and never enough squads for all of them: two are enough
  {
    id: "altars",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    circle: { points: 4, apart: true },
    features: [
      { obstacle: "pillar", count: [1, 2], columns: [3, 6] },
      { obstacle: "wall", count: [1, 1], size: [2, 2], columns: [3, 4], upright: true },
      { obstacle: "barrel", count: [1, 1], columns: [3, 5] },
      { terrain: "rubble", count: [1, 2], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Stones from the sky: every round other hexes to get away from, or to push somebody onto
  {
    id: "starfall",
    ...{ columns: 14, rows: 10, loose: 4, ground: "ash" },
    strikes: { from: 2, until: 12, count: [2, 3], size: [2, 4], harm: 10, to: "crater" },
    features: [
      { obstacle: "pillar", count: [1, 2], columns: [4, 6] },
      { obstacle: "wall", count: [1, 1], size: [2, 2], columns: [4, 5], upright: true },
      { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
      { terrain: "cinders", count: [1, 2], size: [2, 3], columns: [3, 6] },
      { terrain: "abyss", count: [0, 1], size: [1, 2], columns: [5, 6] },
    ],
  },
  // Two captains, and whoever loses theirs loses the battle: guard one, or hunt the other?
  {
    id: "throne-court",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    captains: { shield: 36 },
    features: [
      { obstacle: "wall", count: [2, 2], size: [2, 2], columns: [3, 5], upright: true },
      { obstacle: "pillar", count: [1, 2], columns: [4, 6] },
      { obstacle: "barrel", count: [1, 2], columns: [4, 6] },
      { terrain: "abyss", count: [1, 1], size: [1, 2], columns: [5, 6] },
      { terrain: "rubble", count: [0, 1], size: [2, 3], columns: [4, 6] },
    ],
  },
  // Spikes that rise and sink by themselves, in turn with others: whoever counts along knows where to shove somebody next
  {
    id: "clockwork",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    rhythm: { every: 2, swap: ["grate", "spikes"] },
    features: [
      { terrain: "grate", count: [2, 2], size: [3, 4], columns: [4, 6] },
      { terrain: "spikes", count: [2, 2], size: [2, 3], columns: [4, 6] },
      { obstacle: "pillar", count: [1, 2], columns: [4, 6] },
      { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
    ],
  },
  // Water that carries somebody onto ice, and the ice carries on: a small shove can be a long journey
  {
    id: "ice-river",
    ...{ columns: 14, rows: 10, loose: 4, ground: "snow" },
    features: [
      {
        terrain: "stream-up",
        turned: "stream-down",
        count: [2, 2],
        size: [2, 4],
        columns: [5, 6],
        upright: true,
      },
      { terrain: "ice", count: [2, 3], size: [3, 5], columns: [3, 6] },
      { terrain: "abyss", count: [1, 1], size: [1, 2], columns: [4, 6] },
      { obstacle: "thorn-post", count: [0, 1], columns: [4, 6] },
      { obstacle: "crates", count: [1, 1], columns: [3, 5] },
      { terrain: "drifts", count: [0, 1], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Gusts over a bare ridge, up and down across the way to the enemy: a wall is worth as much as a turn
  {
    id: "storm-ridge",
    ...{ columns: 14, rows: 10, loose: 4, ground: "heath" },
    wind: { every: 2, force: 2, blows: [1, 4, 2, 5] },
    features: [
      { terrain: "abyss", count: [1, 2], size: [2, 3], columns: [4, 6] },
      { obstacle: "wall", count: [1, 2], size: [2, 2], columns: [3, 5] },
      { obstacle: "pillar", count: [1, 2], columns: [4, 6] },
      { obstacle: "thorn-post", count: [1, 1], columns: [4, 6] },
      { terrain: "thicket", count: [0, 1], size: [2, 3], columns: [3, 5] },
    ],
  },
  // The fastest third of each side comes later, between the two armies: strike before they are there, or wait for the own ones?
  {
    id: "crossroads",
    ...{ columns: 14, rows: 10, loose: 4, ground: "sand" },
    reserves: { from: 3, part: 3 },
    features: [
      { obstacle: "wall", count: [1, 2], size: [2, 2], columns: [3, 5], upright: true },
      { terrain: "moss", height: 1, count: [0, 1], size: [2, 4], columns: [4, 6] },
      { terrain: "abyss", count: [0, 1], size: [1, 2], columns: [4, 6] },
      { obstacle: "barrel", count: [1, 2], columns: [4, 6] },
      { terrain: "dunes", count: [1, 2], size: [2, 3], columns: [3, 6] },
    ],
  },
  // Cages in the middle, as far from both: whoever opens one has one fighter more, and has not struck in that turn
  {
    id: "dungeon",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "cage", count: [1, 1], columns: [6, 6] },
      { obstacle: "wall", count: [1, 2], size: [2, 2], columns: [3, 5], upright: true },
      { obstacle: "thorn-post", count: [0, 1], columns: [4, 6] },
      { terrain: "abyss", count: [1, 1], size: [1, 2], columns: [4, 6] },
      { terrain: "rubble", count: [1, 2], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Engines between the armies that shoot away from whoever stands behind them: who has whom in a line, and who comes from behind?
  {
    id: "arsenal",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "ballista", count: [2, 2], columns: [4, 6] },
      { obstacle: "wall", count: [1, 1], size: [2, 2], columns: [3, 5], upright: true },
      { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
      { obstacle: "crates", count: [0, 1], columns: [3, 5] },
      { terrain: "rubble", count: [1, 2], size: [2, 3], columns: [3, 6] },
    ],
  },
  // Banners in the middle: whoever stands beside one strikes harder. Hold the place, shove somebody out of it, or burn it down?
  {
    id: "muster",
    ...{ columns: 14, rows: 10, loose: 4, ground: "heath" },
    features: [
      { obstacle: "war-banner", count: [2, 2], columns: [5, 6] },
      { obstacle: "barrel", count: [1, 2], columns: [4, 6] },
      { obstacle: "palisade", count: [1, 1], size: [2, 2], columns: [3, 5], upright: true },
      { terrain: "thicket", count: [1, 2], size: [2, 3], columns: [3, 6] },
      { terrain: "mud", count: [1, 1], size: [2, 4], columns: [4, 6] },
    ],
  },
  // Gongs that push everybody away: what lies behind whom, and who is there first?
  {
    id: "temple",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "gong", count: [2, 2], columns: [4, 6] },
      { terrain: "abyss", count: [1, 2], size: [2, 3], columns: [3, 6] },
      { terrain: "spikes", count: [1, 2], size: [1, 2], columns: [3, 6] },
      { obstacle: "thorn-post", count: [1, 1], columns: [4, 6] },
      { terrain: "moss", count: [1, 2], size: [2, 4], columns: [3, 6] },
    ],
  },
  // Brambles that grow over the grass: where will there still be a place to stand, and who burns them down at the right moment?
  {
    id: "garden",
    ...{ columns: 14, rows: 10, loose: 4, ground: "grass" },
    features: [
      { terrain: "flagstone", count: [2, 2], size: [5, 7], columns: [3, 6] },
      { terrain: "brambles", count: [2, 2], size: [1, 2], columns: [4, 6] },
      { obstacle: "barrel", count: [2, 2], columns: [4, 6] },
      { obstacle: "pillar", count: [0, 1], columns: [4, 6] },
      { obstacle: "wall", count: [1, 1], size: [2, 2], columns: [3, 5], upright: true },
    ],
  },
  // Two rounds of clear air, then two in which nobody shoots further than two hexes: get close under its cover, or hold out
  {
    id: "moor",
    ...{ columns: 14, rows: 10, loose: 4, ground: "moss" },
    mist: { every: 2, sight: 2 },
    features: [
      { terrain: "mud", count: [2, 2], size: [2, 4], columns: [4, 6] },
      { terrain: "thicket", count: [1, 2], size: [2, 3], columns: [3, 6] },
      { terrain: "abyss", count: [0, 1], size: [1, 2], columns: [4, 6] },
      { obstacle: "palisade", count: [1, 1], size: [2, 2], columns: [3, 5], upright: true },
      { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
    ],
  },
  // Poison works while one waits, and there is a little that heals: strike first, or let it do its work?
  {
    id: "witch-kitchen",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "cauldron", count: [3, 3], columns: [4, 6] },
      { terrain: "spring", count: [1, 1], size: [1, 2], columns: [4, 6] },
      { terrain: "webs", count: [1, 2], size: [2, 3], columns: [3, 6] },
      { obstacle: "pillar", count: [1, 1], columns: [4, 6] },
      { obstacle: "crates", count: [1, 1], size: [1, 2], columns: [3, 5] },
    ],
  },
  // Room to roll: who stands in a line with a boulder, and who gets behind it first?
  {
    id: "quarry",
    ...{ columns: 14, rows: 10, loose: 4, ground: "sand" },
    features: [
      { obstacle: "boulder", count: [3, 3], columns: [3, 6] },
      { terrain: "rubble", count: [1, 2], size: [2, 3], columns: [4, 6] },
      { terrain: "abyss", count: [1, 1], size: [2, 3], columns: [5, 6] },
      { obstacle: "wall", count: [1, 1], size: [1, 2], columns: [4, 6], upright: true },
      { obstacle: "barrel", count: [0, 1], columns: [5, 6] },
    ],
  },
  // Three gifts for each side, one of each kind: fetch one, or strike whoever does?
  {
    id: "runes",
    ...{ columns: 14, rows: 10, loose: 4, ground: "grass" },
    features: [
      { terrain: "rune-shield", count: [1, 1], columns: [4, 6] },
      { terrain: "rune-might", count: [1, 1], columns: [4, 6] },
      { terrain: "rune-ward", count: [1, 1], columns: [4, 6] },
      { obstacle: "pillar", count: [1, 2], columns: [4, 6] },
      { terrain: "thicket", count: [1, 2], size: [2, 3], columns: [3, 6] },
      { terrain: "abyss", count: [0, 1], size: [2, 2], columns: [5, 6] },
    ],
  },
  // Red sand in the middle: strike from it and be struck, or stay outside and wait for whoever steps in?
  {
    id: "red-pit",
    ...{ columns: 14, rows: 10, loose: 4, ground: "sand" },
    features: [
      { terrain: "red-sand", count: [2, 2], size: [5, 7], columns: [4, 6] },
      { obstacle: "wall", count: [1, 1], size: [1, 2], columns: [3, 5], upright: true },
      { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
      { obstacle: "pillar", count: [0, 1], columns: [4, 6] },
      { terrain: "dunes", count: [1, 1], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Trees that heal whoever rests beside them: hold the place, or burn it down so that nobody has it?
  {
    id: "heal-grove",
    ...{ columns: 14, rows: 10, loose: 4, ground: "moss" },
    features: [
      { obstacle: "heal-tree", count: [2, 2], columns: [4, 6] },
      { obstacle: "barrel", count: [1, 2], columns: [4, 6] },
      { terrain: "thicket", count: [1, 2], size: [2, 3], columns: [3, 6] },
      { terrain: "mud", count: [1, 1], size: [2, 4], columns: [4, 6] },
      { terrain: "abyss", count: [0, 1], size: [1, 2], columns: [5, 6] },
    ],
  },
  // Dry stone, until a pot bursts: then it is a slide, and it matters what lies at its end
  {
    id: "ice-cellar",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "frost-pot", count: [2, 3], columns: [4, 6] },
      { terrain: "abyss", count: [1, 1], size: [2, 3], columns: [5, 6] },
      { terrain: "spikes", count: [1, 1], size: [1, 2], columns: [4, 6] },
      { obstacle: "thorn-post", count: [1, 1], columns: [4, 6] },
      { obstacle: "pillar", count: [0, 1], columns: [4, 6] },
      { terrain: "ice", count: [0, 1], size: [2, 3], columns: [4, 6] },
    ],
  },
  // Oil on stone: a slide for as long as nobody has fire, and the kegs and the wood here have enough of it
  {
    id: "oil-mill",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "oil-keg", count: [2, 2], columns: [4, 6] },
      { obstacle: "barrel", count: [1, 2], columns: [4, 6] },
      { obstacle: "palisade", count: [1, 1], size: [2, 2], columns: [3, 5], upright: true },
      { terrain: "abyss", count: [1, 1], size: [1, 2], columns: [5, 6] },
      { terrain: "rubble", count: [0, 1], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Nobody stays where they stand: what lies one hex on, clockwise, around each of the wheels?
  {
    id: "turning-works",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "turntable", count: [2, 2], columns: [4, 6] },
      { terrain: "abyss", count: [2, 2], size: [1, 2], columns: [4, 6] },
      { terrain: "spikes", count: [1, 2], size: [1, 2], columns: [4, 6] },
      { obstacle: "barrel", count: [0, 1], columns: [4, 6] },
      { terrain: "rubble", count: [0, 1], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Two dry rivers across the way: a road for whoever is quick, until somebody breaks a dam. Who is in them by then?
  {
    id: "dry-valley",
    ...{ columns: 14, rows: 10, loose: 4, ground: "moss" },
    features: [
      {
        ...{ terrain: "bed-up", turned: "bed-down", upright: true },
        ...{ count: [2, 2], size: [4, 5], columns: [4, 6] },
      },
      { obstacle: "river-dam", count: [1, 1], columns: [3, 5] },
      { terrain: "abyss", count: [2, 2], size: [1, 2], columns: [4, 6] },
      { obstacle: "thorn-post", count: [0, 1], columns: [4, 6] },
      { obstacle: "barrel", count: [0, 1], columns: [4, 6] },
      { terrain: "thicket", count: [0, 1], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Rails across the way to the enemy, and a cart at the end of each: who has to cross them while somebody stands behind it?
  {
    id: "old-mine",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      {
        ...{ terrain: "cart-rails", carries: "mine-cart", upright: true },
        ...{ count: [2, 2], size: [5, 6], columns: [4, 6] },
      },
      { terrain: "abyss", count: [1, 1], size: [1, 2], columns: [4, 6] },
      { terrain: "rubble", count: [1, 1], size: [2, 3], columns: [3, 5] },
      { obstacle: "crates", count: [0, 1], columns: [3, 5] },
      { obstacle: "barrel", count: [0, 1], columns: [4, 6] },
    ],
  },
  // Seesaws: whoever stands on one waits for somebody to come to the other end. Who comes first, and what lies behind them?
  {
    id: "fun-fair",
    ...{ columns: 14, rows: 10, loose: 4, ground: "grass" },
    features: [
      { terrain: "swing-board", count: [2, 2], size: [2, 2], columns: [4, 6], apart: true },
      { terrain: "abyss", count: [2, 2], size: [1, 2], columns: [4, 6] },
      { obstacle: "gong", count: [1, 1], columns: [4, 6] },
      { obstacle: "thorn-post", count: [0, 1], columns: [4, 6] },
      { obstacle: "spring-cap", count: [0, 1], columns: [4, 6] },
      { terrain: "mud", count: [0, 1], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Hives in the grass and ponds between them: who is nearest when one breaks, and how far is it to the water?
  {
    id: "bee-garden",
    ...{ columns: 14, rows: 10, loose: 4, ground: "grass" },
    features: [
      { obstacle: "beehive", count: [2, 3], columns: [4, 6] },
      { terrain: "shallows", count: [1, 1], size: [2, 3], columns: [3, 6] },
      { terrain: "thicket", count: [1, 1], size: [2, 3], columns: [3, 5] },
      { terrain: "abyss", count: [0, 1], size: [1, 2], columns: [5, 6] },
      { obstacle: "barrel", count: [0, 1], columns: [4, 6] },
    ],
  },
  // Snow above the way, and enough things that make a noise: who is below it when somebody strikes the gong?
  {
    id: "snow-slope",
    ...{ columns: 14, rows: 10, loose: 4, ground: "snow" },
    features: [
      {
        ...{ terrain: "snowfield-down", turned: "snowfield-up" },
        ...{ count: [2, 2], size: [2, 4], columns: [4, 6] },
      },
      { obstacle: "gong", count: [1, 1], columns: [4, 6] },
      { obstacle: "barrel", count: [1, 2], columns: [4, 6] },
      { terrain: "abyss", count: [1, 1], size: [1, 2], columns: [4, 6] },
      { terrain: "ice", count: [0, 1], size: [2, 3], columns: [4, 6] },
    ],
  },
  // A lamp and two mirrors for each side: who gets to the mirror first, and who is in the light then?
  {
    id: "mirror-hall",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { stamp: lamps, count: [1, 1], columns: [3, 5] },
      { obstacle: "crates", count: [1, 1], columns: [4, 6] },
      { terrain: "flagstone", height: 1, count: [0, 1], size: [1, 2], columns: [3, 6] },
    ],
  },
  // Which one boils, and who stands on it when the round ends? One leads into a hole, the other one a hex closer to the enemy
  {
    id: "geyser-field",
    ...{ columns: 14, rows: 10, loose: 4, ground: "moss" },
    features: [
      { stamp: springs, count: [1, 1], columns: [4, 5] },
      { obstacle: "gong", count: [1, 1], columns: [4, 6] },
      { terrain: "shallows", count: [1, 1], size: [1, 2], columns: [3, 6] },
      { obstacle: "thorn-post", count: [0, 1], columns: [4, 6] },
      { terrain: "thicket", count: [0, 1], size: [1, 2], columns: [3, 5] },
    ],
  },
  // The short way is wider than one turn: go through it, wait for the enemy to do so, or walk around? The prize lies in the middle
  {
    id: "quicksands",
    ...{ columns: 14, rows: 10, loose: 4, ground: "sand" },
    features: [
      { terrain: "quicksand", count: [1, 1], size: [6, 8], columns: [5, 6] },
      { terrain: "quicksand", count: [1, 1], size: [2, 4], columns: [4, 5] },
      { obstacle: "gong", count: [0, 1], columns: [4, 5] },
      { obstacle: "lodestone", count: [0, 1], columns: [4, 5] },
      { obstacle: "rocks", count: [1, 2], columns: [3, 6] },
      { terrain: "dunes", count: [0, 1], size: [1, 2], columns: [3, 4] },
    ],
  },
  // Two ponds with a raft each, and a keg on it: who rides along, and who shoots first?
  {
    id: "raft-lake",
    ...{ columns: 14, rows: 10, loose: 4, ground: "grass" },
    features: [
      { stamp: pond, count: [1, 1], columns: [3, 5] },
      { terrain: "thicket", count: [1, 2], size: [1, 2], columns: [3, 6] },
      { terrain: "mud", count: [0, 1], size: [1, 2], columns: [4, 6] },
    ],
  },
  // Two gorges with a bridge each, and firm ground around them: is the short way worth it while somebody stands at the post?
  {
    id: "gorge",
    ...{ columns: 14, rows: 10, loose: 4, ground: "heath" },
    features: [
      { stamp: gorge, count: [1, 1], columns: [4, 5] },
      { obstacle: "barrel", count: [1, 1], columns: [3, 5] },
      { obstacle: "gong", count: [0, 1], columns: [4, 6] },
      { terrain: "thicket", count: [1, 1], size: [1, 2], columns: [3, 5] },
    ],
  },
  // What lies between the stone and whoever it draws? And who wakes it first?
  {
    id: "lodestones",
    ...{ columns: 14, rows: 10, loose: 4, ground: "heath" },
    features: [
      { obstacle: "lodestone", count: [2, 2], columns: [4, 6] },
      { terrain: "spikes", count: [1, 2], size: [1, 2], columns: [4, 6] },
      { terrain: "abyss", count: [1, 1], size: [1, 2], columns: [5, 6] },
      { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
      { terrain: "thicket", count: [1, 2], size: [2, 3], columns: [3, 6] },
    ],
  },
  // Water that turns around: where it carries somebody to depends on when. Whoever counts along rides it to the enemy
  {
    id: "tideway",
    ...{ columns: 14, rows: 10, loose: 4, ground: "moss" },
    rhythm: { every: 2, swap: ["stream-up", "stream-down"] },
    features: [
      {
        ...{ terrain: "stream-up", turned: "stream-down", upright: true },
        ...{ count: [2, 2], size: [4, 5], columns: [4, 6] },
      },
      { terrain: "abyss", count: [2, 2], size: [1, 2], columns: [4, 6] },
      { obstacle: "thorn-post", count: [1, 1], columns: [4, 6] },
      { obstacle: "barrel", count: [0, 1], columns: [4, 6] },
      { terrain: "thicket", count: [1, 1], size: [2, 3], columns: [3, 5] },
    ],
  },
  // Rows of columns to be tipped over, and mushrooms that throw back: what lies behind whom, and who stands in which line?
  {
    id: "ruins",
    ...{ columns: 14, rows: 10, loose: 4, ground: "moss" },
    features: [
      { obstacle: "loose-column", count: [1, 1], size: [3, 3], columns: [3, 6], spaced: true },
      { obstacle: "loose-column", count: [0, 1], size: [2, 2], columns: [3, 6], spaced: true },
      { obstacle: "spring-cap", count: [2, 2], columns: [4, 6] },
      { terrain: "abyss", count: [1, 2], size: [1, 2], columns: [4, 6] },
      { terrain: "thicket", count: [1, 1], size: [2, 3], columns: [3, 6] },
    ],
  },
  // Ponds with a way round them: straight through the water is shorter, until somebody has a jar
  {
    id: "thunder-ponds",
    ...{ columns: 14, rows: 10, loose: 4, ground: "moss" },
    features: [
      { terrain: "shallows", count: [2, 2], size: [5, 7], columns: [4, 6] },
      { obstacle: "storm-jar", count: [2, 3], columns: [3, 6] },
      { terrain: "thicket", count: [1, 2], size: [2, 3], columns: [3, 6] },
      { obstacle: "thorn-post", count: [0, 1], columns: [4, 6] },
      { obstacle: "barrel", count: [0, 1], columns: [4, 6] },
    ],
  },
  // Somebody who does not fight well has to get across, past an army: open a way, or clear the road first?
  {
    id: "trade-road",
    ...{ columns: 14, rows: 10, loose: 4, ground: "sand" },
    task: { kind: "escort", side: "attacker", unit: "humans.priest" },
    features: [
      { terrain: "moss", height: 1, count: [1, 1], size: [3, 4], columns: [4, 6] },
      { obstacle: "wall", count: [1, 1], size: [2, 2], columns: [4, 6], upright: true },
      { obstacle: "crates", count: [1, 2], columns: [3, 6] },
      { terrain: "thicket", count: [1, 2], size: [2, 3], columns: [3, 6] },
      { terrain: "abyss", count: [0, 1], size: [1, 2], columns: [4, 6] },
    ],
  },
  // Time is on one side: whoever holds out has won, and the others have to come
  {
    id: "old-watch",
    ...{ columns: 14, rows: 10, loose: 4, ground: "heath" },
    task: { kind: "hold", side: "attacker", rounds: 8 },
    features: [
      { obstacle: "wall", count: [2, 2], size: [2, 3], columns: [3, 5], upright: true },
      { terrain: "moss", height: 1, count: [1, 1], size: [3, 4], columns: [4, 6] },
      { obstacle: "barrel", count: [1, 2], columns: [4, 6] },
      { terrain: "spikes", count: [0, 1], size: [2, 2], columns: [4, 6] },
      { terrain: "rubble", count: [1, 1], size: [2, 3], columns: [4, 6] },
    ],
  },
  // Three blows at a gate, with everybody around who wants to stop it. Or one keg that gets there
  {
    id: "castle-gate",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    task: { kind: "raze", side: "attacker", gate: "oak-gate", wall: "wall" },
    features: [
      { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
      { obstacle: "wall", count: [1, 1], size: [2, 2], columns: [4, 6], upright: true },
      { terrain: "rubble", count: [1, 2], size: [2, 3], columns: [4, 6] },
      { terrain: "spikes", count: [0, 1], size: [1, 2], columns: [4, 6] },
      { terrain: "moss", height: 1, count: [1, 1], size: [2, 3], columns: [4, 6] },
    ],
  },
  // Taking it is easy, the way home is not: who runs, and who stays to hold them back?
  {
    id: "war-camp",
    ...{ columns: 14, rows: 10, loose: 4, ground: "heath" },
    task: { kind: "fetch", side: "attacker", thing: "clan-colours" },
    features: [
      { terrain: "thicket", count: [2, 2], size: [2, 3], columns: [3, 6] },
      { obstacle: "crates", count: [1, 2], columns: [4, 6] },
      { terrain: "moss", height: 1, count: [1, 1], size: [2, 4], columns: [4, 6] },
      { obstacle: "thorn-post", count: [1, 1], columns: [4, 6] },
      { terrain: "abyss", count: [0, 1], size: [1, 2], columns: [5, 6] },
    ],
  },
  // Archers everywhere to be pleased about, until the first pot bursts
  {
    id: "smokehouse",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "smoke-pot", count: [2, 3], columns: [3, 6] },
      { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
      { terrain: "moss", height: 1, count: [1, 1], size: [3, 4], columns: [3, 6] },
      { obstacle: "crates", count: [1, 2], columns: [4, 6] },
      { terrain: "spikes", count: [0, 1], size: [1, 2], columns: [4, 6] },
    ],
  },
  // Who is first? Whoever got to a glass last. One of the two is always closer to the others
  {
    id: "hall-of-hours",
    ...{ columns: 14, rows: 10, loose: 4, ground: "sand" },
    features: [
      { obstacle: "hourglass", count: [1, 1], columns: [5, 6] },
      { terrain: "flagstone", height: 1, count: [1, 1], size: [3, 4], columns: [4, 6] },
      { obstacle: "wall", count: [1, 1], size: [2, 2], columns: [4, 6], upright: true },
      { obstacle: "barrel", count: [0, 1], columns: [4, 6] },
      { terrain: "dunes", count: [1, 1], size: [2, 3], columns: [3, 6] },
    ],
  },
  // Whoever feels safe in the last row stands in the first one a moment later
  {
    id: "swap-meet",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "swap-stone", count: [2, 2], columns: [3, 6] },
      { terrain: "abyss", count: [1, 1], size: [1, 3], columns: [5, 6] },
      { terrain: "moss", height: 1, count: [1, 1], size: [3, 4], columns: [3, 6] },
      { obstacle: "crates", count: [1, 2], columns: [4, 6] },
      { terrain: "spikes", count: [0, 1], size: [1, 2], columns: [4, 6] },
    ],
  },
  // Nobody wants to be the last one who has touched it
  {
    id: "bomb-works",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "bomb", count: [2, 2], columns: [4, 6] },
      { obstacle: "wall", count: [1, 1], size: [2, 2], columns: [4, 6], upright: true },
      { terrain: "rubble", count: [1, 1], size: [2, 3], columns: [3, 6] },
      { terrain: "moss", height: 1, count: [1, 1], size: [2, 4], columns: [3, 6] },
      { obstacle: "crates", count: [0, 1], columns: [4, 6] },
    ],
  },
  // Whoever stands alone in front is hit from afar, and whoever hides behind their friends is not
  {
    id: "doll-house",
    ...{ columns: 14, rows: 10, loose: 4, ground: "moss" },
    features: [
      { obstacle: "voodoo-doll", count: [2, 2], columns: [3, 6] },
      { obstacle: "wall", count: [1, 1], size: [2, 2], columns: [4, 6], upright: true },
      { terrain: "rubble", count: [1, 1], size: [2, 3], columns: [3, 6] },
      { terrain: "flagstone", height: 1, count: [1, 1], size: [2, 4], columns: [3, 6] },
      { obstacle: "crates", count: [1, 1], columns: [4, 6] },
    ],
  },
  // Small ones for everybody: whoever has a turn to spare makes one bigger, and whoever comes first uses it
  {
    id: "snowball-field",
    ...{ columns: 14, rows: 10, loose: 4, ground: "snow" },
    features: [
      { obstacle: "snowball", count: [2, 2], columns: [3, 5] },
      { obstacle: "snowball-large", count: [1, 1], columns: [5, 6] },
      { terrain: "drifts", count: [1, 1], size: [2, 3], columns: [3, 6] },
      { terrain: "ice", count: [1, 1], size: [2, 4], columns: [4, 6] },
      { obstacle: "wall", count: [1, 1], size: [1, 2], columns: [3, 6], upright: true },
    ],
  },
  // Two of them, and the fight has to go somewhere between them
  {
    id: "dragon-den",
    ...{ columns: 14, rows: 10, loose: 4, ground: "ash" },
    features: [
      { obstacle: "dragon-asleep", count: [1, 1], columns: [5, 6] },
      { terrain: "cinders", count: [1, 1], size: [2, 3], columns: [3, 6] },
      { terrain: "flagstone", height: 1, count: [1, 1], size: [2, 4], columns: [3, 5] },
      { obstacle: "crates", count: [1, 1], columns: [3, 5] },
      { obstacle: "wall", count: [1, 1], size: [1, 2], columns: [3, 5], upright: true },
    ],
  },
  // Whoever is behind a wall is not behind it for long
  {
    id: "circus",
    ...{ columns: 14, rows: 10, loose: 4, ground: "sand" },
    features: [
      { obstacle: "circus-cannon", count: [2, 2], columns: [3, 4] },
      { obstacle: "wall", count: [1, 1], size: [2, 2], columns: [5, 6], upright: true },
      { obstacle: "barrel", count: [0, 1], columns: [4, 6] },
      { terrain: "flagstone", height: 1, count: [1, 1], size: [2, 4], columns: [4, 6] },
      { obstacle: "crates", count: [1, 1], columns: [4, 6] },
    ],
  },
  // Somebody has to feed them, or everybody goes the long way round
  {
    id: "hothouse",
    ...{ columns: 14, rows: 10, loose: 4, ground: "grass" },
    features: [
      { obstacle: "snapjaw", count: [2, 3], columns: [4, 6] },
      { terrain: "thicket", count: [1, 1], size: [2, 3], columns: [3, 6] },
      { terrain: "shallows", count: [1, 1], size: [2, 3], columns: [4, 6] },
      { obstacle: "wall", count: [1, 1], size: [1, 2], columns: [3, 6], upright: true },
    ],
  },
  // Never stand in one line with a box and a hole
  {
    id: "toy-shop",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "jack-box", count: [2, 2], columns: [3, 5] },
      { terrain: "abyss", count: [1, 2], size: [2, 3], columns: [4, 6] },
      { obstacle: "crates", count: [1, 1], columns: [4, 6] },
      { terrain: "planks", count: [1, 1], size: [2, 3], columns: [3, 6] },
    ],
  },
  // Whoever gets there first can stand behind somebody else for a while
  {
    id: "goat-farm",
    ...{ columns: 14, rows: 10, loose: 4, ground: "grass" },
    features: [
      { obstacle: "scapegoat", count: [2, 2], columns: [4, 6] },
      { terrain: "thicket", count: [1, 1], size: [2, 3], columns: [3, 6] },
      { obstacle: "palisade", count: [1, 1], size: [2, 3], columns: [3, 5], upright: true },
      { terrain: "grass", height: 1, count: [1, 1], size: [3, 4], columns: [4, 6] },
    ],
  },
  // A whole turn for a cake: who is worth it?
  {
    id: "pastry",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "cake-stand", count: [2, 2], columns: [4, 6] },
      { obstacle: "crates", count: [1, 1], columns: [3, 5] },
      { obstacle: "wall", count: [1, 1], size: [1, 2], columns: [3, 6], upright: true },
      { terrain: "rubble", count: [1, 1], size: [2, 3], columns: [4, 6] },
    ],
  },
  // Where will everybody slide to, and what is there?
  {
    id: "bathhouse",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "wash-tub", count: [3, 3], columns: [3, 6] },
      { terrain: "abyss", count: [1, 2], size: [2, 3], columns: [4, 6] },
      { terrain: "shallows", count: [1, 1], size: [2, 3], columns: [4, 6] },
    ],
  },
  // Who is on the triangle, and who stands safely in the middle of it?
  {
    id: "hunting-ground",
    ...{ columns: 14, rows: 10, loose: 4, ground: "grass" },
    features: [
      { obstacle: "boomerang-rack", count: [2, 2], columns: [4, 6] },
      { terrain: "rubble", count: [1, 2], size: [2, 3], columns: [3, 6] },
      { obstacle: "crates", count: [0, 1], size: [1, 1], columns: [3, 5] },
    ],
  },
  // Who can afford to sleep now, and who watches over them?
  {
    id: "dormitory",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "camp-bed", count: [2, 2], columns: [3, 5] },
      { obstacle: "wall", count: [1, 2], size: [1, 2], columns: [3, 6], upright: true },
      { terrain: "rubble", count: [1, 1], size: [2, 3], columns: [4, 6] },
    ],
  },
  // Who stands in one line with a rod, and what lies between?
  {
    id: "fishing-pond",
    ...{ columns: 14, rows: 10, loose: 4, ground: "moss" },
    features: [
      { obstacle: "fishing-rod", count: [2, 2], columns: [3, 5] },
      { terrain: "deep-water", count: [1, 1], size: [2, 3], columns: [5, 6] },
      { terrain: "shallows", count: [1, 2], size: [2, 3], columns: [4, 6] },
      { obstacle: "crates", count: [1, 1], columns: [3, 6] },
    ],
  },
  // Eat first, or be there first?
  {
    id: "soup-kitchen",
    ...{ columns: 14, rows: 10, loose: 4, ground: "flagstone" },
    features: [
      { obstacle: "chilli-pot", count: [2, 2], columns: [3, 5] },
      { obstacle: "crates", count: [1, 1], columns: [3, 6] },
      { terrain: "rubble", count: [1, 2], size: [2, 3], columns: [4, 6] },
    ],
  },
  // Win it first, then keep the others away from it
  {
    id: "totem-vale",
    ...{ columns: 14, rows: 10, loose: 4, ground: "grass" },
    features: [
      { obstacle: "totem", count: [1, 2], columns: [5, 6] },
      { terrain: "moss", height: 1, count: [1, 1], size: [3, 4], columns: [3, 6] },
      { terrain: "rubble", count: [1, 1], size: [2, 3], columns: [3, 6] },
      { obstacle: "crates", count: [1, 1], columns: [4, 6] },
      { terrain: "spikes", count: [0, 1], size: [1, 2], columns: [4, 6] },
    ],
  },
  // Everything at once
  {
    id: "coliseum",
    ...{ columns: 17, rows: 10, loose: 4, ground: "sand" },
    features: [
      { terrain: "abyss", count: [2, 2], size: [2, 3], columns: [6, 8] },
      { obstacle: "wall", count: [2, 2], size: [2, 2], columns: [4, 6], upright: true },
      { obstacle: "thorn-post", count: [1, 2], columns: [4, 7] },
      { obstacle: "barrel", count: [2, 2], columns: [5, 7] },
      { terrain: "dunes", count: [1, 1], size: [2, 3], columns: [5, 7] },
      { terrain: "spikes", count: [1, 2], size: [2, 2], columns: [5, 8] },
      { terrain: "grate", count: [1, 2], size: [2, 3], columns: [5, 8] },
      { obstacle: "spike-lever", count: [1, 1], columns: [4, 7] },
    ],
  },
] satisfies BoardDef[];

const [FIGHTER, SHOOTER, GUARD, CASTER, CHAMPION] = [0, 1, 2, 3, 4];
// Unlocked by victories. The enemies show them earlier, so that everybody knows what to look forward to
const [SKIRMISHER, SPECIALIST, FAR_SHOOTER, COLOSSUS] = [5, 6, 7, 8];
// Only from two others, see `merges`: rouses, wards off, gathers force
const [HERALD, BULWARK, STRIKER] = [9, 10, 11];
// Two of those, with the gifts of both, and at last one who has everything
const [GUARDIAN, MARSHAL, CONQUEROR, TITAN] = [12, 13, 14, 15];
const [MASTERS, LEGENDS] = [
  [HERALD, BULWARK, STRIKER],
  [GUARDIAN, MARSHAL, CONQUEROR],
];
const BASIC = [FIGHTER, SHOOTER, GUARD, CASTER, CHAMPION, SKIRMISHER, SPECIALIST, FAR_SHOOTER];
const foes = (rank: number, ...roles: readonly number[]) => roles.map((role) => ({ role, rank }));

const gems = (count: number) => ({ gems: count });
/** Only leaders bring them, so what they buy is worth a harder battle. */
const seals = (count: number) => ({ seals: count });
const talents = (count: number) => ({ "talent-points": count });

/** One piece each. Every one asks who needs it most, and two of them take something as well. */
export const items = [
  { id: "blade", cost: gems(2), attack: 3 },
  { id: "mail", cost: gems(2), armour: 2, initiative: -2 },
  { id: "boots", cost: gems(2), speed: 1, initiative: 3 },
  { id: "heartstone", cost: gems(3), health: 12 },
  { id: "warmask", cost: gems(3), attack: 6, armour: -2 },
  { id: "lens", cost: gems(3), range: 1, far: true },
  // For seals: each lets anybody do what otherwise only some kinds can
  { id: "hookchain", cost: seals(1), ability: { use: "pull", range: 3, distance: 2, reload: 2 } },
  { id: "jaws", cost: seals(1), ability: { use: "trap", range: 1, harm: 10, reload: 2 } },
  { id: "runestone", cost: seals(1), ability: { use: "shield", range: 3, amount: 10, reload: 2 } },
  { id: "phoenix", cost: seals(1), ability: { use: "heal", range: 0, amount: 16, reload: 3 } },
  {
    ...{ id: "emberheart", cost: seals(2) },
    ability: { use: "blast", range: 3, radius: 1, attack: 11, reload: 3, burn: { harm: 4, rounds: 1 } },
  },
  { id: "crown", cost: seals(2), health: 15, attack: 4, armour: 1 },
] satisfies ItemDef[];

/** After each wave of the onslaught three of them, for one to be chosen: mend what is there, or become stronger? */
export const boons = [
  { id: "aegis", use: "shield", amount: 12 },
  { id: "feast", use: "heal", percent: 60 },
  { id: "second-life", use: "revive", percent: 60 },
  { id: "war-horn", use: "orders", count: 1 },
  { id: "gift-blade", use: "item", item: "blade" },
  { id: "gift-boots", use: "item", item: "boots" },
  { id: "gift-heartstone", use: "item", item: "heartstone" },
  { id: "gift-runestone", use: "item", item: "runestone" },
  { id: "gift-emberheart", use: "item", item: "emberheart" },
] satisfies BoonDef[];

export const ladder = {
  id: "tournament",
  // 38 for each on average (measured on 2026-12-27; 31 when all who stood got 45). Helping counts, so that healers keep up
  experience: { victory: 35, defeat: 20, deeds: { best: 15, routed: 10, helped: 5, most: 30 } },
  limit: 10,
  // Enough for a fighter
  start: gems(3),
  consolation: gems(2),
  refund: 50,
  // Who the two are decides what they can become. What is worth more costs more, and takes more fighters: the army has ten places
  merges: [
    { role: COLOSSUS, to: 3, of: BASIC, from: 2, cost: gems(3) },
    ...[
      { role: HERALD, with: [CASTER, SPECIALIST] },
      { role: BULWARK, with: [GUARD, COLOSSUS] },
      { role: STRIKER, with: [FIGHTER, CHAMPION, SKIRMISHER, SHOOTER, FAR_SHOOTER] },
    ].map((one) => ({
      ...one,
      ...{ to: 1, of: [...BASIC, COLOSSUS], from: 2, battle: 5, cost: gems(6) },
    })),
    ...[
      { role: GUARDIAN, of: [HERALD, BULWARK] },
      { role: MARSHAL, of: [HERALD, STRIKER] },
      { role: CONQUEROR, of: [BULWARK, STRIKER] },
    ].map((one) => ({ ...one, ...{ to: 1, from: 1, battle: 8, cost: gems(14) } })),
    { role: TITAN, to: 1, of: LEGENDS, from: 1, battle: 12, cost: gems(30) },
  ],
  challenges: [
    { id: "even-match", raised: 0, reward: 100 },
    { id: "long-odds", raised: 40, reward: 150 },
  ],
  armies,
  bosses: Object.fromEntries(Object.entries(bosses).map(([faction, { id }]) => [faction, id])),
  names,
  // The last one only in a second tournament
  unlocks: [
    { role: SKIRMISHER, wins: 2, from: 3 },
    { role: SPECIALIST, wins: 5, from: 4 },
    { role: FAR_SHOOTER, wins: 9, from: 6 },
    { role: COLOSSUS, wins: 14, from: 8 },
  ],
  gear: [
    { item: "blade", from: 3 },
    { item: "mail", from: 3 },
    { item: "boots", from: 4 },
    { item: "heartstone", from: 5 },
    { item: "warmask", from: 6 },
    { item: "lens", from: 7 },
    // From the battle against the first leader on, so that everybody sees what the seals are for
    ...["hookchain", "jaws", "runestone", "phoenix", "emberheart", "crown"].map((item) => ({
      item,
      from: 6,
    })),
  ],
  // About what somebody does in one tournament who tries for it
  titles: [
    { id: "shover", of: "chasm", count: 10 },
    { id: "firebug", of: "ground", count: 8 },
    { id: "fireworks", of: "blast", count: 4 },
    { id: "rock", of: "warded", count: 15 },
    { id: "kingslayer", of: "leaders", count: 4 },
    { id: "hammer", of: "blow", count: 60 },
  ],
  // Before battles 4, 7 and 10, and one for each league
  heirlooms: { from: [4, 7, 10], offers: 3, most: 6 },
  // Most battles are decided by then, and for the others there is no hiding in a corner
  closing: { from: 10, to: "lava", rage: 50 },
  // In the middle, as far from both: whoever opens one does not strike in that turn. Not in the first battles, where one
  // fighter more or less decides
  treasure: { from: 3, chance: 50, features: [{ obstacle: "chest", count: [1, 1], columns: [4, 6] }] },
  // One for each league. What it puts on the ground comes on top of what the place has itself
  laws: [
    { id: "frost", features: [{ terrain: "ice", count: [2, 3], size: [3, 5], columns: [3, 6] }] },
    { id: "gunpowder", features: [{ obstacle: "barrel", count: [3, 4], size: [1, 2], columns: [4, 7] }] },
    { id: "iron-skin", shield: 8 },
    { id: "narrowing", closing: { from: 7, to: "lava", rage: 50 } },
    { id: "thorns", features: [{ terrain: "spikes", count: [3, 4], size: [1, 3], columns: [3, 7] }] },
    { id: "wells", features: [{ terrain: "spring", count: [2, 3], size: [1, 2], columns: [3, 7] }] },
    { id: "rot", features: [{ terrain: "planks", count: [2, 2], size: [2, 4], columns: [4, 7] }] },
    {
      id: "flood",
      features: [
        { terrain: "stream-east", turned: "stream-west", count: [1, 2], size: [2, 4], columns: [3, 6] },
        {
          terrain: "stream-up",
          turned: "stream-down",
          count: [1, 1],
          size: [2, 4],
          columns: [4, 7],
          upright: true,
        },
      ],
    },
    // On top of the usual chests, for whoever wins
    { id: "gold-rush", features: [{ obstacle: "chest", count: [1, 2], columns: [4, 6] }] },
    { id: "war-cries", orders: 1 },
    // Whoever can heal is worth more, and no first blow is too weak
    { id: "weariness", wounds: 25 },
    // Two turns in which only blades, bows and feet count: get into the right place meanwhile
    { id: "hush", silence: 2 },
    {
      id: "palisades",
      features: [
        { obstacle: "palisade", count: [1, 1], size: [2, 2], columns: [3, 5], upright: true },
        { obstacle: "thorn-post", count: [1, 2], columns: [4, 6] },
      ],
    },
    // Up and down, as on the windy ridge, but weaker and less often
    { id: "gale", wind: { every: 3, force: 1, blows: [1, 4, 2, 5] } },
    { id: "late-riders", reserves: { from: 3, part: 4 } },
    {
      id: "hill-country",
      features: [{ terrain: "heath", height: 1, count: [2, 3], size: [2, 4], columns: [3, 7] }],
    },
    // Two rounds for the archers, then two for everybody else
    { id: "fog", mist: { every: 2, sight: 2 } },
    { id: "prisoners", features: [{ obstacle: "cage", count: [1, 1], columns: [5, 6] }] },
    // Something to pull everywhere, and enough to stand on at the wrong moment
    {
      id: "machinery",
      features: [
        { terrain: "grate", count: [2, 3], size: [2, 3], columns: [4, 7] },
        { obstacle: "spike-lever", count: [1, 1], columns: [3, 6] },
      ],
    },
    // One ballista for each army, wherever they fight
    { id: "siege", features: [{ obstacle: "ballista", count: [1, 1], columns: [4, 6] }] },
    // One gong for each army, wherever they fight
    { id: "resounding", features: [{ obstacle: "gong", count: [1, 1], columns: [4, 6] }] },
    { id: "raised-banners", features: [{ obstacle: "war-banner", count: [1, 2], columns: [5, 6] }] },
    // From one half into the other with one step, on every board
    { id: "open-gates", features: [{ terrain: "moon-gate", count: [1, 1], columns: [3, 5] }] },
    { id: "witches-brew", features: [{ obstacle: "cauldron", count: [1, 2], columns: [4, 6] }] },
    // Whoever wants to be quick has to go around
    { id: "cobwebs", features: [{ terrain: "webs", count: [2, 3], size: [2, 3], columns: [3, 7] }] },
    // Cover for whoever stands in it. On grass the thorns take one place after the other
    {
      id: "wilderness",
      features: [
        { terrain: "thicket", count: [2, 2], size: [2, 3], columns: [3, 6] },
        { terrain: "brambles", count: [1, 1], size: [1, 2], columns: [4, 6] },
      ],
    },
    { id: "rolling-stones", features: [{ obstacle: "boulder", count: [1, 2], columns: [4, 6] }] },
    // One of each kind on each half
    {
      id: "rune-magic",
      features: ["rune-shield", "rune-might", "rune-ward"].map((terrain) => ({
        ...{ terrain, count: [1, 1] as const, columns: [4, 6] as const },
      })),
    },
    // Red sand on every board: nobody has to step on it, but whoever does strikes first and hard
    { id: "battle-fever", features: [{ terrain: "red-sand", count: [2, 3], size: [3, 5], columns: [3, 7] }] },
    { id: "orchard", features: [{ obstacle: "heal-tree", count: [1, 1], columns: [4, 6] }] },
    // Two that each are known by themselves: nobody sees far, and nobody stays where they are
    { id: "stormy-night", mist: { every: 2, sight: 2 }, wind: { every: 3, force: 1, blows: [1, 4, 2, 5] } },
    { id: "deep-freeze", features: [{ obstacle: "frost-pot", count: [1, 2], columns: [4, 6] }] },
    { id: "magnetism", features: [{ obstacle: "lodestone", count: [1, 1], columns: [4, 6] }] },
    // The oil mill, the turning works and the dry valley everywhere, but less of each
    {
      id: "grease",
      features: [
        { obstacle: "oil-keg", count: [1, 2], columns: [4, 6] },
        { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
      ],
    },
    { id: "whirligig", features: [{ obstacle: "turntable", count: [1, 2], columns: [4, 6] }] },
    {
      id: "spring-tide",
      features: [
        {
          ...{ terrain: "bed-up", turned: "bed-down", upright: true },
          ...{ count: [1, 2], size: [4, 5], columns: [4, 6] },
        },
        { obstacle: "river-dam", count: [1, 1], columns: [3, 5] },
      ],
    },
    // The same with carts, seesaws and bees
    {
      id: "branch-line",
      features: [
        {
          ...{ terrain: "cart-rails", carries: "mine-cart", upright: true },
          ...{ count: [1, 1], size: [5, 6], columns: [4, 6] },
        },
      ],
    },
    {
      id: "playground",
      features: [{ terrain: "swing-board", count: [1, 2], size: [2, 2], columns: [4, 6], apart: true }],
    },
    {
      id: "bee-season",
      features: [
        { obstacle: "beehive", count: [1, 2], columns: [4, 6] },
        { terrain: "shallows", count: [1, 1], size: [1, 2], columns: [3, 5] },
      ],
    },
    // And with bridges, snow, rafts and light
    { id: "narrow-ways", features: [{ stamp: footbridge, count: [1, 1], columns: [3, 6] }] },
    {
      id: "heavy-snow",
      features: [
        {
          ...{ terrain: "snowfield-down", turned: "snowfield-up" },
          ...{ count: [1, 2], size: [2, 3], columns: [4, 6] },
        },
        { obstacle: "gong", count: [1, 1], columns: [4, 6] },
      ],
    },
    { id: "ferry-service", features: [{ stamp: pool, count: [1, 1], columns: [3, 6] }] },
    { id: "limelight", features: [{ stamp: lamp, count: [1, 1], columns: [3, 6] }] },
    { id: "under-pressure", features: [{ stamp: vents, count: [1, 1], columns: [3, 6] }] },
    {
      id: "soft-ground",
      features: [{ terrain: "quicksand", count: [1, 2], size: [3, 5], columns: [4, 6] }],
    },
    // For whoever has few archers, and for whoever is slow
    { id: "thick-air", features: [{ obstacle: "smoke-pot", count: [1, 2], columns: [4, 6] }] },
    { id: "borrowed-time", features: [{ obstacle: "hourglass", count: [1, 1], columns: [4, 6] }] },
    { id: "open-market", features: [{ obstacle: "swap-stone", count: [1, 2], columns: [4, 6] }] },
    { id: "short-fuse", features: [{ obstacle: "bomb", count: [1, 2], columns: [4, 6] }] },
    { id: "pins-and-needles", features: [{ obstacle: "voodoo-doll", count: [1, 1], columns: [3, 6] }] },
    { id: "contested-ground", features: [{ obstacle: "totem", count: [1, 1], columns: [5, 6] }] },
    { id: "snowball-season", features: [{ obstacle: "snowball", count: [1, 1], columns: [3, 6] }] },
    { id: "light-sleepers", features: [{ obstacle: "dragon-asleep", count: [1, 1], columns: [4, 6] }] },
    { id: "circus-in-town", features: [{ obstacle: "circus-cannon", count: [1, 1], columns: [3, 6] }] },
    { id: "green-thumb", features: [{ obstacle: "snapjaw", count: [1, 2], columns: [4, 6] }] },
    { id: "surprise-party", features: [{ obstacle: "jack-box", count: [1, 1], columns: [3, 6] }] },
    { id: "someone-to-blame", features: [{ obstacle: "scapegoat", count: [1, 1], columns: [4, 6] }] },
    { id: "cake-fight", features: [{ obstacle: "cake-stand", count: [1, 1], columns: [4, 6] }] },
    { id: "spring-cleaning", features: [{ obstacle: "wash-tub", count: [1, 2], columns: [3, 6] }] },
    { id: "many-happy-returns", features: [{ obstacle: "boomerang-rack", count: [1, 1], columns: [4, 6] }] },
    { id: "siesta", features: [{ obstacle: "camp-bed", count: [1, 1], columns: [3, 5] }] },
    { id: "catch-of-the-day", features: [{ obstacle: "fishing-rod", count: [1, 1], columns: [3, 6] }] },
    { id: "extra-hot", features: [{ obstacle: "chilli-pot", count: [1, 1], columns: [3, 5] }] },
    // Everybody comes hurt, and there is something to be done about it everywhere
    {
      ...{ id: "field-hospital", wounds: 25 },
      features: [
        { obstacle: "heal-tree", count: [1, 1], columns: [4, 6] },
        { terrain: "spring", count: [1, 2], size: [1, 2], columns: [3, 6] },
      ],
    },
    // Slow ground, but whoever is in it is harder to hit
    {
      id: "downpour",
      features: [
        { terrain: "shallows", count: [2, 3], size: [3, 5], columns: [3, 6] },
        { obstacle: "storm-jar", count: [1, 1], columns: [4, 6] },
      ],
    },
    { id: "trenches", features: [{ terrain: "crater", count: [2, 3], size: [2, 3], columns: [3, 7] }] },
    // The throne court everywhere: no army is so large that it could do without its best one
    { id: "crowned-heads", captains: { shield: 36 } },
    // The clockwork everywhere
    {
      ...{ id: "drumbeat", rhythm: { every: 2, swap: ["grate", "spikes"] } },
      features: [
        { terrain: "grate", count: [1, 2], size: [2, 3], columns: [4, 7] },
        { terrain: "spikes", count: [1, 2], size: [2, 3], columns: [4, 7] },
      ],
    },
    {
      id: "falling-stars",
      strikes: { from: 2, until: 12, count: [1, 2], size: [1, 3], harm: 8, to: "crater" },
    },
  ],
  // The laws once more, each for a single battle. After the first ones, in which the board is new enough
  twists: { from: 4, chance: 35 },
  // Whoever sees the plan can bring the right ones. The first roles get the highest ranks
  doctrines: {
    ...{ from: 5, chance: 60 },
    kinds: [
      { id: "volley", roles: [SHOOTER, GUARD, FAR_SHOOTER, SHOOTER, GUARD, SHOOTER, CASTER] },
      { id: "phalanx", roles: [GUARD, CHAMPION, CASTER, GUARD, FIGHTER, GUARD, SHOOTER] },
      { id: "hunt", roles: [SKIRMISHER, CHAMPION, FIGHTER, SKIRMISHER, FIGHTER, SKIRMISHER, SHOOTER] },
      { id: "coven", roles: [CASTER, SPECIALIST, GUARD, CASTER, FIGHTER, SPECIALIST, GUARD] },
      { id: "giants", roles: [COLOSSUS, FIGHTER, SHOOTER, COLOSSUS, SPECIALIST, FIGHTER, SHOOTER] },
      { id: "storm", roles: [CHAMPION, FIGHTER, CHAMPION, CASTER, FIGHTER, CHAMPION, GUARD] },
      // Two that bring what they need: it lies there for both sides
      {
        id: "sappers",
        roles: [SPECIALIST, SKIRMISHER, FIGHTER, SHOOTER, SPECIALIST, GUARD, SKIRMISHER],
        features: [{ obstacle: "barrel", count: [2, 2], columns: [4, 6] }],
      },
      {
        id: "fortress",
        roles: [GUARD, SHOOTER, FAR_SHOOTER, GUARD, CASTER, FIGHTER, GUARD],
        features: [{ obstacle: "wall", count: [1, 1], size: [2, 2], columns: [3, 4], upright: true }],
      },
      {
        id: "trappers",
        roles: [CHAMPION, SPECIALIST, SKIRMISHER, GUARD, CHAMPION, SHOOTER, SKIRMISHER],
        features: [{ terrain: "spikes", count: [2, 2], size: [2, 3], columns: [4, 6] }],
      },
      // From up there they shoot further. The hills are there for both sides
      {
        id: "lookout",
        roles: [SHOOTER, GUARD, FAR_SHOOTER, FIGHTER, SHOOTER, GUARD, SKIRMISHER],
        features: [{ terrain: "heath", height: 1, count: [1, 2], size: [3, 4], columns: [4, 6] }],
      },
      // Two that want something else besides the victory, and leave it to whoever is faster
      {
        id: "raiders",
        roles: [SKIRMISHER, FIGHTER, SHOOTER, SKIRMISHER, CASTER, FIGHTER, CHAMPION],
        features: [{ obstacle: "chest", count: [1, 1], columns: [4, 6] }],
      },
      {
        id: "jailers",
        roles: [GUARD, CASTER, SPECIALIST, FIGHTER, GUARD, SHOOTER, CASTER],
        features: [{ obstacle: "cage", count: [1, 1], columns: [5, 6] }],
      },
      {
        id: "besiegers",
        roles: [SHOOTER, GUARD, SPECIALIST, FIGHTER, GUARD, FAR_SHOOTER, SKIRMISHER],
        features: [{ obstacle: "ballista", count: [1, 1], columns: [4, 6] }],
      },
      // Over grass they grow, anywhere else they only lie there
      {
        id: "thornkeepers",
        roles: [CASTER, GUARD, SHOOTER, SPECIALIST, FIGHTER, GUARD, SKIRMISHER],
        features: [{ terrain: "brambles", count: [2, 2], size: [2, 3], columns: [4, 6] }],
      },
      // Three that want to be somewhere before the others: at the gongs, beside the banner, on firm ground
      {
        id: "ringers",
        roles: [CHAMPION, GUARD, SPECIALIST, SHOOTER, CHAMPION, GUARD, CASTER],
        features: [{ obstacle: "gong", count: [1, 1], columns: [4, 6] }],
      },
      {
        id: "standard-bearers",
        roles: [CHAMPION, SHOOTER, CHAMPION, GUARD, CASTER, FIGHTER, CHAMPION],
        features: [{ obstacle: "war-banner", count: [1, 1], columns: [5, 6] }],
      },
      {
        id: "skaters",
        roles: [GUARD, SHOOTER, SPECIALIST, GUARD, SKIRMISHER, FAR_SHOOTER, GUARD],
        features: [
          { terrain: "ice", count: [1, 2], size: [4, 6], columns: [3, 6] },
          { obstacle: "thorn-post", count: [1, 1], columns: [4, 6] },
        ],
      },
      // Three that use what most only walk around: poison, gates in their back, webs before their bows
      {
        id: "brewers",
        roles: [CHAMPION, SHOOTER, SPECIALIST, SHOOTER, CHAMPION, GUARD, SPECIALIST],
        features: [{ obstacle: "cauldron", count: [1, 2], columns: [4, 6] }],
      },
      {
        id: "gatekeepers",
        roles: [CHAMPION, SHOOTER, FIGHTER, CHAMPION, SHOOTER, SKIRMISHER, FIGHTER],
        features: [{ terrain: "moon-gate", count: [1, 1], columns: [3, 5] }],
      },
      {
        id: "spinners",
        roles: [SHOOTER, GUARD, FAR_SHOOTER, SKIRMISHER, GUARD, SHOOTER, CASTER],
        features: [{ terrain: "webs", count: [2, 2], size: [2, 3], columns: [4, 6] }],
      },
      // Three with something in the middle that is worth more to them than to others, unless somebody is there first
      {
        id: "quarrymen",
        roles: [GUARD, CHAMPION, FIGHTER, GUARD, SHOOTER, CHAMPION, SPECIALIST],
        features: [{ obstacle: "boulder", count: [1, 2], columns: [4, 6] }],
      },
      {
        id: "storm-callers",
        roles: [FAR_SHOOTER, GUARD, SHOOTER, SPECIALIST, GUARD, FAR_SHOOTER, SHOOTER],
        features: [
          { terrain: "shallows", count: [1, 2], size: [4, 6], columns: [4, 6] },
          { obstacle: "storm-jar", count: [1, 2], columns: [4, 6] },
        ],
      },
      {
        id: "rune-hunters",
        roles: [CHAMPION, SKIRMISHER, SHOOTER, SKIRMISHER, CHAMPION, FAR_SHOOTER, SKIRMISHER],
        features: [
          { terrain: "rune-might", count: [1, 1], columns: [5, 6] },
          { terrain: "rune-shield", count: [1, 1], columns: [5, 6] },
        ],
      },
      {
        id: "wellkeepers",
        roles: [CHAMPION, SHOOTER, CHAMPION, CASTER, FIGHTER, SHOOTER, CHAMPION],
        features: [{ terrain: "spring", count: [1, 2], size: [1, 2], columns: [5, 6] }],
      },
      // Three that fight for a place, or against everything that stands
      {
        id: "pit-fighters",
        roles: [FIGHTER, CHAMPION, SKIRMISHER, FIGHTER, CHAMPION, GUARD, SHOOTER],
        features: [{ terrain: "red-sand", count: [1, 2], size: [4, 6], columns: [4, 6] }],
      },
      {
        id: "tree-wardens",
        roles: [CHAMPION, SHOOTER, GUARD, CHAMPION, SHOOTER, GUARD, CHAMPION],
        features: [{ obstacle: "heal-tree", count: [1, 1], columns: [5, 6] }],
      },
      {
        id: "wreckers",
        roles: [CHAMPION, SPECIALIST, GUARD, CHAMPION, SPECIALIST, SKIRMISHER, FIGHTER],
        features: [
          { obstacle: "boulder", count: [1, 1], columns: [4, 6] },
          { obstacle: "barrel", count: [2, 2], columns: [4, 6] },
        ],
      },
      // Three that move whoever stands in their way: over ice, towards a stone, with the water
      {
        id: "frost-bringers",
        roles: [CHAMPION, GUARD, SHOOTER, CHAMPION, GUARD, SHOOTER, SKIRMISHER],
        features: [
          { obstacle: "frost-pot", count: [1, 2], columns: [4, 6] },
          { obstacle: "thorn-post", count: [1, 1], columns: [4, 6] },
        ],
      },
      {
        id: "stone-wakers",
        roles: [CHAMPION, FIGHTER, CHAMPION, SPECIALIST, FIGHTER, GUARD, SHOOTER],
        features: [{ obstacle: "lodestone", count: [1, 1], columns: [4, 6] }],
      },
      {
        id: "river-folk",
        roles: [CHAMPION, SHOOTER, SKIRMISHER, CHAMPION, SHOOTER, FIGHTER, SKIRMISHER],
        features: [
          { terrain: "stream-east", turned: "stream-west", count: [1, 2], size: [2, 4], columns: [3, 6] },
        ],
      },
      // Three with something that waits for the right moment: a spark, a turn, a flood
      {
        id: "oil-burners",
        roles: [SHOOTER, SPECIALIST, GUARD, SHOOTER, CHAMPION, SPECIALIST, FAR_SHOOTER],
        features: [
          { obstacle: "oil-keg", count: [1, 2], columns: [4, 6] },
          { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
        ],
      },
      {
        id: "wheelwrights",
        roles: [CHAMPION, GUARD, FIGHTER, CHAMPION, GUARD, SHOOTER, SKIRMISHER],
        features: [
          { obstacle: "turntable", count: [1, 1], columns: [4, 6] },
          { terrain: "spikes", count: [1, 2], size: [1, 2], columns: [4, 6] },
        ],
      },
      {
        id: "lock-keepers",
        roles: [SHOOTER, CHAMPION, GUARD, SKIRMISHER, SHOOTER, CHAMPION, GUARD],
        features: [
          {
            ...{ terrain: "bed-up", turned: "bed-down", upright: true },
            ...{ count: [1, 1], size: [4, 5], columns: [4, 6] },
          },
          { obstacle: "river-dam", count: [1, 1], columns: [3, 5] },
        ],
      },
      // Three that let something loose: a cart, a plank, bees
      {
        id: "miners",
        roles: [CHAMPION, GUARD, FIGHTER, SPECIALIST, CHAMPION, GUARD, SHOOTER],
        features: [
          {
            ...{ terrain: "cart-rails", carries: "mine-cart", upright: true },
            ...{ count: [1, 1], size: [5, 6], columns: [4, 6] },
          },
          { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
        ],
      },
      {
        id: "acrobats",
        roles: [CHAMPION, SKIRMISHER, GUARD, CHAMPION, SKIRMISHER, SHOOTER, FIGHTER],
        features: [
          { terrain: "swing-board", count: [1, 2], size: [2, 2], columns: [4, 6], apart: true },
          { terrain: "spikes", count: [1, 2], size: [1, 2], columns: [4, 6] },
        ],
      },
      {
        id: "beekeepers",
        roles: [SHOOTER, GUARD, FAR_SHOOTER, SKIRMISHER, SHOOTER, GUARD, CASTER],
        features: [
          { obstacle: "beehive", count: [1, 2], columns: [4, 6] },
          { terrain: "shallows", count: [1, 1], size: [1, 2], columns: [3, 5] },
        ],
      },
      // Four with ways and ground that do not stay as they are
      {
        id: "rope-cutters",
        roles: [SHOOTER, GUARD, FAR_SHOOTER, GUARD, SHOOTER, SKIRMISHER, CHAMPION],
        features: [
          { stamp: footbridge, count: [1, 1], columns: [3, 6] },
          { obstacle: "barrel", count: [1, 1], columns: [4, 6] },
        ],
      },
      {
        id: "mountaineers",
        roles: [CHAMPION, GUARD, SHOOTER, FIGHTER, SPECIALIST, GUARD, CHAMPION],
        features: [
          {
            ...{ terrain: "snowfield-down", turned: "snowfield-up" },
            ...{ count: [1, 2], size: [2, 3], columns: [4, 6] },
          },
          { obstacle: "gong", count: [1, 1], columns: [4, 6] },
          { obstacle: "barrel", count: [0, 1], columns: [4, 6] },
        ],
      },
      {
        id: "raftsmen",
        roles: [CHAMPION, SHOOTER, SKIRMISHER, CHAMPION, SHOOTER, FIGHTER, CASTER],
        features: [{ stamp: pool, count: [1, 1], columns: [3, 6] }],
      },
      {
        id: "lamplighters",
        roles: [GUARD, SPECIALIST, FAR_SHOOTER, GUARD, SKIRMISHER, CASTER, FIGHTER],
        features: [
          { stamp: lamp, count: [1, 1], columns: [3, 6] },
          { obstacle: "crates", count: [0, 1], columns: [4, 6] },
        ],
      },
      // One is carried over your heads, the other one waits until you are stuck
      {
        id: "geyser-riders",
        roles: [CHAMPION, SKIRMISHER, GUARD, CHAMPION, FIGHTER, SPECIALIST, SHOOTER],
        features: [{ stamp: vents, count: [1, 1], columns: [3, 6] }],
      },
      {
        id: "desert-guides",
        roles: [FAR_SHOOTER, GUARD, SHOOTER, SPECIALIST, SHOOTER, GUARD, CASTER],
        features: [
          { terrain: "quicksand", count: [1, 2], size: [3, 6], columns: [4, 6] },
          { obstacle: "gong", count: [0, 1], columns: [4, 6] },
        ],
      },
      // One takes the archers out of the battle, the other one turns the slow into the quick
      {
        id: "smokers",
        roles: [FIGHTER, CHAMPION, SKIRMISHER, FIGHTER, GUARD, CHAMPION, SPECIALIST],
        features: [{ obstacle: "smoke-pot", count: [2, 2], columns: [4, 6] }],
      },
      {
        id: "clockmakers",
        roles: [GUARD, FIGHTER, CASTER, SHOOTER, GUARD, SPECIALIST, FAR_SHOOTER],
        features: [{ obstacle: "hourglass", count: [1, 1], columns: [4, 6] }],
      },
      // One stands among the others all of a sudden, the other one makes them run
      {
        id: "traders",
        roles: [CHAMPION, FIGHTER, GUARD, CHAMPION, SKIRMISHER, CASTER, FIGHTER],
        features: [{ obstacle: "swap-stone", count: [2, 2], columns: [4, 6] }],
      },
      {
        id: "fuse-lighters",
        roles: [SKIRMISHER, GUARD, SPECIALIST, SHOOTER, FIGHTER, FAR_SHOOTER, GUARD],
        features: [{ obstacle: "bomb", count: [2, 2], columns: [4, 6] }],
      },
      // Quick ones who are never the nearest, and a wall of heavy ones around a pole
      {
        id: "puppeteers",
        roles: [SKIRMISHER, FIGHTER, SKIRMISHER, GUARD, SHOOTER, CASTER, FIGHTER],
        features: [{ obstacle: "voodoo-doll", count: [1, 1], columns: [3, 6] }],
      },
      {
        id: "pole-guards",
        roles: [GUARD, FIGHTER, FIGHTER, GUARD, CHAMPION, CASTER, FIGHTER],
        features: [{ obstacle: "totem", count: [1, 1], columns: [5, 6] }],
      },
      // Somebody rolls while the others hold you up, and archers who need not come close to it
      {
        id: "snowballers",
        roles: [SKIRMISHER, GUARD, FIGHTER, SKIRMISHER, SHOOTER, GUARD, FIGHTER],
        features: [{ obstacle: "snowball-large", count: [1, 2], columns: [4, 6] }],
      },
      {
        id: "dragon-keepers",
        roles: [GUARD, SHOOTER, FIGHTER, FAR_SHOOTER, GUARD, SKIRMISHER, FIGHTER],
        features: [{ obstacle: "dragon-asleep", count: [1, 1], columns: [5, 6] }],
      },
      // Some fly over everybody and land among the archers, and others keep plants and need only push you a little
      {
        id: "cannonballs",
        roles: [SKIRMISHER, FIGHTER, SHOOTER, GUARD, SKIRMISHER, FIGHTER, CASTER],
        features: [{ obstacle: "circus-cannon", count: [1, 2], columns: [5, 6] }],
      },
      {
        id: "gardeners",
        roles: [GUARD, SHOOTER, GUARD, CASTER, FIGHTER, FAR_SHOOTER, FIGHTER],
        features: [{ obstacle: "snapjaw", count: [2, 3], columns: [5, 6] }],
      },
      // Some knock you away from whoever you want to get at, and others let a goat take what was meant for them
      {
        id: "toymakers",
        roles: [GUARD, SHOOTER, FIGHTER, SKIRMISHER, FAR_SHOOTER, FIGHTER, GUARD],
        features: [{ obstacle: "jack-box", count: [1, 2], columns: [5, 6] }],
      },
      {
        id: "goatherds",
        roles: [FIGHTER, SHOOTER, CASTER, FIGHTER, GUARD, FAR_SHOOTER, CHAMPION],
        features: [{ obstacle: "scapegoat", count: [1, 2], columns: [5, 6] }],
      },
      // Their cakes are for whoever is strongest, their tubs for whoever stands in a row
      {
        id: "confectioners",
        roles: [GUARD, FIGHTER, SHOOTER, FIGHTER, CASTER, SKIRMISHER, CHAMPION],
        features: [{ obstacle: "cake-stand", count: [1, 1], columns: [5, 6] }],
      },
      {
        id: "bath-attendants",
        roles: [GUARD, GUARD, SHOOTER, FIGHTER, FAR_SHOOTER, CASTER, FIGHTER],
        features: [{ obstacle: "wash-tub", count: [1, 2], columns: [5, 6] }],
      },
      // Their boomerangs are for whoever stands close together, their beds for whoever has come back hurt
      {
        id: "boomerang-throwers",
        roles: [GUARD, SKIRMISHER, SHOOTER, GUARD, FIGHTER, CASTER, FAR_SHOOTER],
        features: [{ obstacle: "boomerang-rack", count: [1, 1], columns: [5, 6] }],
      },
      {
        id: "sleepyheads",
        roles: [GUARD, GUARD, FIGHTER, SHOOTER, CHAMPION, CASTER, FIGHTER],
        features: [{ obstacle: "camp-bed", count: [1, 2], columns: [5, 6] }],
      },
      // Their rods are for whoever stands at the back, their pots for whoever wears iron
      {
        id: "anglers",
        roles: [GUARD, FIGHTER, GUARD, SKIRMISHER, FIGHTER, CHAMPION, CASTER],
        features: [{ obstacle: "fishing-rod", count: [1, 2], columns: [5, 6] }],
      },
      {
        id: "chilli-cooks",
        roles: [GUARD, FIGHTER, FIGHTER, SHOOTER, SKIRMISHER, CHAMPION, CASTER],
        features: [{ obstacle: "chilli-pot", count: [1, 1], columns: [5, 6] }],
      },
      // Whatever somebody has built up, now they have to find its weakness
      { id: "mirror", roles: [FIGHTER, SHOOTER, GUARD, CASTER, CHAMPION], mirror: true },
      // Two that come with more or with fewer than usual
      {
        id: "swarm",
        roles: [FIGHTER, SKIRMISHER, SHOOTER, FIGHTER, CASTER, SKIRMISHER, GUARD],
        trade: "numbers",
      },
      {
        id: "veterans",
        roles: [CHAMPION, GUARD, SHOOTER, FIGHTER, CASTER, CHAMPION, GUARD],
        trade: "ranks",
      },
    ],
  },
  // The same roles for both sides. Here everything is there from the start, also the leaders: nothing can be won
  free: [
    { id: "skirmish", squads: foes(1, FIGHTER, SHOOTER, GUARD) },
    { id: "fray", squads: foes(2, FIGHTER, SKIRMISHER, SHOOTER, GUARD, CASTER, CHAMPION) },
    { id: "with-leaders", squads: foes(2, FIGHTER, SHOOTER, GUARD, CASTER), boss: true },
    {
      id: "great-battle",
      squads: [
        ...foes(3, FIGHTER, SHOOTER, CASTER, COLOSSUS),
        ...foes(2, SKIRMISHER, GUARD, CHAMPION, SPECIALIST, FAR_SHOOTER),
      ],
    },
    { id: "clash-of-titans", squads: foes(1, TITAN, MARSHAL, CONQUEROR, HERALD, BULWARK, STRIKER) },
  ],
  // Between a fray (46) and a great battle (105): ten beginners cost about half of it, four masters all
  custom: {
    ...{ id: "own-army", budget: gems(60) },
    squads: foes(2, FIGHTER, SKIRMISHER, SHOOTER, GUARD, CASTER, CHAMPION),
  },
  // For the 60 gems of one's own army. Both edges must have room when a wave comes while the last one still stands
  onslaught: {
    ...{ waves: 8, every: 6, rest: 16, first: gems(12), more: gems(4), boss: 8, boons: 3 },
    places: ["ramparts", "springs", "heights", "columns"],
  },
  // From what happens by itself to what has to be planned. Each points at something the boards or the ladder offer
  badges: [
    { id: "deep-end", goal: { of: "chasm", count: 1 } },
    { id: "clean-sweep", grade: 2, goal: { of: "chasm", count: 3 } },
    { id: "powder-keg", grade: 2, goal: { of: "blast", count: 3 } },
    { id: "leverage", goal: { of: "lever", count: 2 } },
    { id: "hot-ground", goal: { of: "ground", count: 2 } },
    { id: "ring-lord", grade: 2, goal: { of: "circle" } },
    { id: "kingbreaker", grade: 2, goal: { of: "leader" } },
    { id: "all-home", grade: 2, goal: { of: "unhurt", foes: 5 } },
    { id: "short-work", grade: 2, goal: { of: "fast", rounds: 6, foes: 5 } },
    { id: "joined-forces", goal: { of: "tier", count: 1 } },
    { id: "brick-wall", grade: 2, goal: { of: "warded", count: 5 } },
    { id: "thunderclap", grade: 2, goal: { of: "blow", count: 100 } },
    { id: "living-legend", grade: 2, goal: { of: "tier", count: 2 } },
    { id: "titanic", grade: 3, goal: { of: "tier", count: 3 } },
    { id: "one-squad-army", grade: 3, goal: { of: "routed", count: 4 } },
    { id: "against-the-tide", grade: 3, goal: { of: "outnumbered", by: 3 } },
    { id: "champion", grade: 3, goal: { of: "finish", division: 0 } },
    { id: "league-winner", grade: 3, goal: { of: "finish", division: 1 } },
  ],
  // The first battle, one against one, has nobody to give an order to
  orders: { from: 2, choice: 4 },
  // Only large places, because up to ten stand on each side. Not the circle: there heads count
  ways: {
    from: 5,
    maps: [
      "ramparts",
      "bridges",
      "portals",
      "heights",
      "springs",
      "powder",
      "walkways",
      "columns",
      "rapids",
      "starfall",
      "throne-court",
      "clockwork",
      "ice-river",
      "storm-ridge",
      "crossroads",
      "trade-road",
      "old-watch",
      "castle-gate",
      "war-camp",
      "smokehouse",
      "hall-of-hours",
      "swap-meet",
      "bomb-works",
      "doll-house",
      "totem-vale",
      "snowball-field",
      "dragon-den",
      "circus",
      "hothouse",
      "toy-shop",
      "goat-farm",
      "pastry",
      "bathhouse",
      "hunting-ground",
      "dormitory",
      "fishing-pond",
      "soup-kitchen",
      "dungeon",
      "moor",
      "arsenal",
      "garden",
      "temple",
      "muster",
      "witch-kitchen",
      "quarry",
      "runes",
      "thunder-ponds",
      "red-pit",
      "heal-grove",
      "ice-cellar",
      "lodestones",
      "tideway",
      "ruins",
      "oil-mill",
      "turning-works",
      "dry-valley",
      "old-mine",
      "fun-fair",
      "bee-garden",
      "gorge",
      "snow-slope",
      "raft-lake",
      "geyser-field",
      "quicksands",
      "mirror-hall",
    ],
  },
  // From battle 3 on: before that every gem is needed for the army. The prizes follow how rarely it happens by itself
  wagers: {
    ...{ from: 3, offers: 2, stake: gems(1) },
    goals: [
      { id: "wager-chasm", goal: { of: "chasm", count: 1 }, prize: gems(2) },
      { id: "wager-chasms", goal: { of: "chasm", count: 2 }, prize: gems(5) },
      { id: "wager-blast", goal: { of: "blast", count: 2 }, prize: gems(4) },
      { id: "wager-lever", goal: { of: "lever", count: 1 }, prize: gems(3) },
      { id: "wager-ground", goal: { of: "ground", count: 1 }, prize: gems(3) },
      { id: "wager-hero", goal: { of: "routed", count: 3 }, prize: gems(3) },
      { id: "wager-fast", goal: { of: "fast", rounds: 6, foes: 3 }, prize: gems(5) },
      { id: "wager-unhurt", goal: { of: "unhurt", foes: 3 }, prize: gems(7) },
    ],
  },
  // Only for whoever is on the third rank or has merged. The fifth takes about eleven battles, the tenth thirty
  levels: { experience: 50, more: 15, shield: 2, most: 10 },
  perks: { level: 5, most: 5 },
  // The maintainer won every battle of the fourth league (2026-12-31). A victory asks for more, a defeat for a good deal less: whoever wins
  // two of three stays where they are. Only in the leagues: the tournament is close enough (28 of 50 won, both sides "normal")
  balance: {
    ...{ from: 13, percent: 100, victory: 5, defeat: 10, least: -35, highest: 60 },
    ...{ most: 60, each: 3, times: 3 },
  },
  division: {
    ...{ level: 1, raised: 20 },
    // The enemies have learned to merge as well: from the second league on, and a titan at last
    merged: [
      [],
      [MASTERS],
      [MASTERS, MASTERS],
      [LEGENDS],
      [LEGENDS, MASTERS],
      [LEGENDS, LEGENDS],
      [[TITAN]],
      [[TITAN], LEGENDS, LEGENDS],
      [[TITAN], [TITAN], LEGENDS],
      [[TITAN], [TITAN], LEGENDS, LEGENDS],
      [[TITAN], [TITAN], [TITAN], LEGENDS],
      [[TITAN], [TITAN], [TITAN], [TITAN], LEGENDS],
    ],
    steps: [
      {
        map: "ramparts",
        others: ["heights", "springs", "throne-court", "ice-river", "crossroads", "dungeon", "arsenal"],
        joins: [],
        reward: gems(11),
        foes: [
          ...foes(3, GUARD),
          ...foes(2, FIGHTER, FIGHTER, SKIRMISHER, SHOOTER, CASTER, SPECIALIST, CHAMPION, GUARD),
        ],
      },
      {
        map: "stone-circle",
        others: ["altars", "throne-court"],
        joins: [],
        reward: gems(11),
        foes: [
          ...foes(3, FIGHTER, SHOOTER),
          // As many as the player has: in the circle heads count
          ...foes(2, FIGHTER, SKIRMISHER, SHOOTER, GUARD, GUARD, CASTER, SPECIALIST, CHAMPION),
        ],
      },
      {
        map: "powder",
        others: ["rapids", "starfall", "clockwork", "storm-ridge", "moor", "garden", "temple"],
        joins: [],
        reward: { ...gems(12), ...talents(1) },
        foes: [
          ...foes(3, FIGHTER, CHAMPION),
          ...foes(2, FIGHTER, SKIRMISHER, SHOOTER, GUARD, CASTER, SPECIALIST, COLOSSUS),
        ],
      },
      {
        map: "altars",
        others: ["stone-circle", "throne-court"],
        joins: [],
        reward: gems(12),
        foes: [
          ...foes(3, FIGHTER, SHOOTER, GUARD),
          // As many as the player has, as in the stone circle
          ...foes(2, FIGHTER, SKIRMISHER, GUARD, CASTER, FAR_SHOOTER, SPECIALIST, CHAMPION),
        ],
      },
      {
        map: "columns",
        others: [
          "bridges",
          "trade-road",
          "old-watch",
          "castle-gate",
          "war-camp",
          "smokehouse",
          "hall-of-hours",
          "swap-meet",
          "bomb-works",
          "doll-house",
          "totem-vale",
          "snowball-field",
          "dragon-den",
          "circus",
          "hothouse",
          "toy-shop",
          "goat-farm",
          "pastry",
          "bathhouse",
          "hunting-ground",
          "dormitory",
          "fishing-pond",
          "soup-kitchen",
          "portals",
          "rapids",
          "clockwork",
          "crossroads",
          "dungeon",
          "muster",
          "witch-kitchen",
          "quarry",
          "runes",
          "thunder-ponds",
          "red-pit",
          "heal-grove",
          "ice-cellar",
          "lodestones",
          "tideway",
          "ruins",
          "oil-mill",
          "turning-works",
          "dry-valley",
          "old-mine",
          "fun-fair",
          "bee-garden",
          "gorge",
          "snow-slope",
          "raft-lake",
          "geyser-field",
          "quicksands",
          "mirror-hall",
        ],
        joins: [],
        reward: gems(13),
        foes: [
          ...foes(3, FIGHTER, GUARD, CASTER, CHAMPION),
          ...foes(2, FIGHTER, SKIRMISHER, SHOOTER, FAR_SHOOTER, SPECIALIST, COLOSSUS),
        ],
      },
      {
        map: "coliseum",
        joins: [],
        reward: { ...gems(15), ...seals(2), ...talents(2) },
        boss: true,
        foes: [...foes(3, FIGHTER, SHOOTER), ...foes(2, SKIRMISHER, GUARD, CASTER, FAR_SHOOTER, SPECIALIST)],
      },
    ],
  },
  steps: [
    { map: "yard", joins: [FIGHTER], reward: gems(4), foes: foes(1, FIGHTER) },
    { map: "brink", joins: [SHOOTER, GUARD], reward: gems(5), foes: foes(1, FIGHTER, SHOOTER) },
    {
      map: "ramparts",
      others: ["brink", "heights"],
      joins: [],
      reward: gems(6),
      foes: foes(1, FIGHTER, FIGHTER, SHOOTER),
    },
    {
      map: "lake",
      others: ["ramparts", "heights"],
      joins: [CASTER],
      reward: gems(7),
      foes: foes(1, FIGHTER, FIGHTER, GUARD, CASTER),
    },
    {
      map: "portals",
      others: [
        "bridges",
        "lake",
        "throne-court",
        "starfall",
        "clockwork",
        "crossroads",
        "dungeon",
        "muster",
        "runes",
        "thunder-ponds",
        "red-pit",
        "heal-grove",
        "ice-cellar",
      ],
      joins: [],
      reward: gems(7),
      foes: foes(1, FIGHTER, FIGHTER, SHOOTER, GUARD, CASTER),
    },
    {
      map: "powder",
      others: ["columns", "ramparts"],
      joins: [CHAMPION],
      reward: { ...gems(8), ...seals(1), ...talents(1) },
      boss: true,
      foes: foes(1, FIGHTER, SHOOTER),
    },
    {
      map: "heights",
      others: [
        "ramparts",
        "bridges",
        "starfall",
        "ice-river",
        "moor",
        "garden",
        "temple",
        "muster",
        "witch-kitchen",
        "quarry",
        "runes",
        "thunder-ponds",
        "red-pit",
        "heal-grove",
        "ice-cellar",
        "lodestones",
        "tideway",
        "ruins",
        "oil-mill",
        "turning-works",
        "dry-valley",
        "old-mine",
        "fun-fair",
        "bee-garden",
        "gorge",
        "snow-slope",
        "raft-lake",
        "geyser-field",
        "quicksands",
        "mirror-hall",
      ],
      joins: [],
      reward: gems(9),
      foes: [
        ...foes(2, FIGHTER, SHOOTER, GUARD),
        ...foes(1, FIGHTER, SKIRMISHER, SPECIALIST, CASTER, CHAMPION),
      ],
    },
    {
      map: "stone-circle",
      others: ["altars", "throne-court"],
      joins: [],
      reward: gems(11),
      foes: [
        ...foes(2, FIGHTER, SKIRMISHER, SHOOTER, GUARD, CASTER, CHAMPION),
        ...foes(1, FAR_SHOOTER, GUARD),
      ],
    },
    {
      map: "springs",
      others: [
        "trade-road",
        "old-watch",
        "castle-gate",
        "war-camp",
        "smokehouse",
        "hall-of-hours",
        "swap-meet",
        "bomb-works",
        "doll-house",
        "totem-vale",
        "snowball-field",
        "dragon-den",
        "circus",
        "hothouse",
        "toy-shop",
        "goat-farm",
        "pastry",
        "bathhouse",
        "hunting-ground",
        "dormitory",
        "fishing-pond",
        "soup-kitchen",
        "columns",
        "heights",
        "throne-court",
        "clockwork",
        "crossroads",
        "dungeon",
        "moor",
        "arsenal",
        "garden",
        "runes",
        "thunder-ponds",
        "red-pit",
        "heal-grove",
        "ice-cellar",
      ],
      joins: [],
      reward: gems(12),
      foes: [
        ...foes(2, FIGHTER, SHOOTER, GUARD, CASTER, CHAMPION),
        ...foes(1, SKIRMISHER, GUARD, FAR_SHOOTER, SPECIALIST),
      ],
    },
    {
      map: "walkways",
      others: [
        "powder",
        "portals",
        "starfall",
        "storm-ridge",
        "crossroads",
        "arsenal",
        "temple",
        "trade-road",
        "old-watch",
        "castle-gate",
        "war-camp",
        "smokehouse",
        "quarry",
      ],
      joins: [],
      reward: gems(12),
      foes: [
        ...foes(2, FIGHTER, SKIRMISHER, SHOOTER, GUARD, CASTER, CHAMPION),
        ...foes(1, FIGHTER, SHOOTER, FAR_SHOOTER),
      ],
    },
    {
      map: "rapids",
      others: [
        "columns",
        "walkways",
        "bridges",
        "ice-river",
        "storm-ridge",
        "muster",
        "witch-kitchen",
        "quarry",
        "runes",
        "thunder-ponds",
        "red-pit",
        "heal-grove",
        "ice-cellar",
        "lodestones",
        "tideway",
        "ruins",
        "oil-mill",
        "turning-works",
        "dry-valley",
        "old-mine",
        "fun-fair",
        "bee-garden",
        "gorge",
        "snow-slope",
        "raft-lake",
        "geyser-field",
        "quicksands",
        "mirror-hall",
      ],
      joins: [],
      reward: gems(13),
      foes: [
        ...foes(3, FIGHTER, GUARD),
        ...foes(2, FIGHTER, SKIRMISHER, SHOOTER, CASTER, CHAMPION),
        ...foes(1, FAR_SHOOTER, COLOSSUS),
      ],
    },
    {
      map: "coliseum",
      joins: [],
      reward: { ...gems(13), ...seals(2), ...talents(1) },
      boss: true,
      foes: [...foes(3, FIGHTER), ...foes(2, SHOOTER, SKIRMISHER, CASTER), ...foes(1, GUARD, FAR_SHOOTER)],
    },
  ],
} satisfies LadderDef;
