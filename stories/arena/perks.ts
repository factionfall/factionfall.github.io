// The talent tree for whoever is on the fifth level (docs/stories/arena.md §6). Three branches, each with a gift at its end that
// otherwise only masters have: so an old shooter can grow into something of its own without merging.
import type { PerkDef } from "../../src/story/types.ts";

const points = (count: number) => ({ "talent-points": count });

export const perks: readonly PerkDef[] = [
  { ...{ id: "keen-edge", branch: "wrath", cost: points(1) }, attack: 4 },
  { ...{ id: "onrush", branch: "wrath", cost: points(2) }, attack: 3, initiative: 4 },
  { ...{ id: "pent-up", branch: "wrath", cost: points(3) }, charge: { turns: 4, percent: 100 } },
  { ...{ id: "vigour", branch: "bastion", cost: points(1) }, health: 18 },
  { ...{ id: "ironhide", branch: "bastion", cost: points(2) }, health: 8, armour: 2 },
  {
    ...{ id: "untouchable", branch: "bastion", cost: points(3) },
    ability: { use: "ward", range: 0, hits: 2, reload: 8 },
  },
  { ...{ id: "outrider", branch: "command", cost: points(1) }, speed: 1 },
  { ...{ id: "veteran", branch: "command", cost: points(2) }, health: 10, attack: 2, initiative: 3 },
  {
    ...{ id: "warcry", branch: "command", cost: points(3) },
    ability: { use: "rouse", range: 2, percent: 100, reload: 2 },
  },
];
