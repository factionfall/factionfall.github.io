// Bandits, runaways of every people. Nobody can hire them: they camp on the map of the campaign. None of them is strong, but each
// has a trick, and against each trick there is something to be done: stay together, cut off the way, look where you step.
import type { UnitDef } from "../../../src/story/types.ts";

export const robberUnits: readonly UnitDef[] = [
  // Takes shield, ward and rousing, strikes and is gone. Only whoever has cornered it can strike back
  {
    ...{ id: "robbers.cutpurse", health: 19, attack: 9, armour: 0, speed: 4, initiative: 12, range: 1 },
    snatches: 2,
  },
  // Terrible for whoever has wandered off, harmless for everybody else
  {
    ...{ id: "robbers.highwayman", health: 27, attack: 10, armour: 1, speed: 4, initiative: 8, range: 1 },
    preys: 60,
  },
  {
    ...{ id: "robbers.trapper", health: 21, attack: 9, armour: 0, speed: 3, initiative: 6, range: 3 },
    abilities: [{ use: "trap", range: 2, harm: 10, reload: 1 }],
  },
  // The more of the others still stand, the worse he is
  {
    ...{ id: "robbers.chief", health: 58, attack: 13, armour: 2, speed: 3, initiative: 5, range: 1 },
    ...{ steady: true, fury: 30 },
    abilities: [
      { use: "rouse", range: 3, percent: 60, reload: 1 },
      { use: "pull", range: 3, distance: 2, reload: 2 },
    ],
  },
];
