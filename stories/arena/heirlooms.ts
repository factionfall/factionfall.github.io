// What the whole army has for the rest of a tournament and all leagues after it (docs/stories/arena.md §6). Either a small gain for
// everybody, a gain with a price, or something that changes every board, for both sides.
import type { HeirloomDef } from "../../src/story/types.ts";

export const heirlooms: readonly HeirloomDef[] = [
  { id: "first-drum", initiative: 3 },
  { id: "iron-oath", armour: 1, initiative: -1 },
  { id: "pilgrims-staff", speed: 1, health: -4 },
  { id: "old-oak", health: 6 },
  { id: "blood-pact", attack: 2, armour: -1 },
  { id: "lead-soles", steady: true, initiative: -2 },
  { id: "locked-shields", shield: 6 },
  { id: "war-chest", reward: { gems: 1 } },
  { id: "fencing-book", experience: 30 },
  // Whoever takes these wants to play with them, so a little comes with it for one's own side
  {
    ...{ id: "powder-horn", attack: 1 },
    features: [{ obstacle: "barrel", count: [1, 2], columns: [4, 6] }],
  },
  {
    ...{ id: "storm-glass", initiative: 2 },
    features: [
      { terrain: "shallows", count: [1, 1], size: [4, 5], columns: [4, 6] },
      { obstacle: "storm-jar", count: [1, 1], columns: [4, 6] },
    ],
  },
  {
    ...{ id: "rolling-stone", health: 3 },
    features: [{ obstacle: "boulder", count: [1, 1], columns: [4, 6] }],
  },
];
