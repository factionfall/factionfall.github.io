// Those whom others bring onto the board during a battle. Nobody can recruit them, and they are the same however far their
// master has risen: they stand in the way, make a flank and strike a little, but never decide a battle alone.
import type { UnitAbilityDef, UnitDef } from "../../../src/story/types.ts";

export const summoned: readonly UnitDef[] = [
  { id: "necromancers.risen", health: 12, attack: 7, armour: 0, speed: 3, initiative: 4, range: 1 },
  { id: "demons.ember", health: 12, attack: 8, armour: 0, speed: 4, initiative: 7, range: 1 },
];

/** Of either side, each of them once, and they stay. */
export const raiseFallen: UnitAbilityDef = {
  ...{ use: "summon", unit: "necromancers.risen", fallen: true, range: 3, reload: 2 },
};
/** One at a time, gone with the caller. */
export const callEmber: UnitAbilityDef = { use: "summon", unit: "demons.ember", range: 1, reload: 3 };
