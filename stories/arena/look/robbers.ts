// Bandits (factions/robbers.ts): hoods, patches and whatever they have picked up somewhere. The larger the sack, the longer the day was.
import type { PartDef } from "../../../src/story/figure.ts";
import type { ModelDef } from "../../../src/story/model.ts";
import { ball, limb } from "./forms.ts";
import {
  BLUE,
  body,
  CROSSBOW,
  cloth,
  dwarf,
  GOLD,
  GREEN,
  HAIR,
  human,
  orc,
  RED,
  steel,
  TWO_HANDS,
  TWO_WEAPONS,
} from "./peoples.ts";
import { boulders } from "./unlocked.ts";

const LEATHER = "#7a5638";
const DARK = "#3b3029";
/** On the back, with something golden looking out of it. */
const sack = (big: number): PartDef[] => [
  ball("chest", "#b8925c", [0.08, 0.12, -0.5], [0.34 * big, 0.38 * big, 0.3 * big]),
  limb("chest", LEATHER, [0.06, 0.12 + 0.3 * big, -0.46], [0.02, 0.2 + 0.46 * big, -0.42], [0.13, 0.17]),
  ball("chest", GOLD, [0, 0.24 + 0.46 * big, -0.42], [0.1, 0.09, 0.1]),
];
/** A cloth over mouth and nose. */
const scarf = (paint: PartDef["paint"]): PartDef[] => [
  ball("head", paint, [0, 0.16, 0.1], [0.46, 0.2, 0.42]),
  limb("head", paint, [0.18, 0.16, -0.36], [0.34, -0.12, -0.52], [0.09, 0.03]),
];
const patch: PartDef[] = [
  ball("head", "#1d1714", [0.17, 0.42, 0.44], [0.12, 0.12, 0.06]),
  limb("head", "#1d1714", [0.1, 0.5, 0.44], [-0.36, 0.72, 0.2], [0.03, 0.03]),
];

export const robberLooks: Record<string, ModelDef> = {
  "unit.robbers.cutpurse": human({
    parts: body("Rogue", "Rogue_Head_Hooded", "Knife", "Knife_Offhand"),
    paint: [...cloth(GREEN, DARK), [HAIR.brown, "faction"], ["#889398", LEATHER]],
    extra: [...scarf("faction"), ...sack(1)],
    size: [0.86, 0.86],
    moves: TWO_WEAPONS,
  }),
  "unit.robbers.highwayman": orc({
    parts: body("Rogue", "Rogue_Head_Hooded", "Rogue_Cape", "1H_Sword", "1H_Axe_Offhand"),
    paint: [...cloth(GREEN, LEATHER), [HAIR.brown, DARK], ["#889398", "faction"]],
    extra: scarf("faction"),
    size: [1.08, 1.08],
    moves: TWO_WEAPONS,
  }),
  "unit.robbers.trapper": dwarf("#5b4632")({
    parts: body("Rogue", "Barbarian_Head", "Barbarian_Hat", "2H_Crossbow"),
    paint: [...cloth(GREEN, "#5d6b3a"), ["#889398", "faction"]],
    extra: [
      // Jaws of iron on the belt
      ...[-1, 1].map((side) =>
        limb("hips", "#8d959c", [0.42 * side, 0.02, -0.1], [0.5 * side, -0.2, 0.22], [0.1, 0.04]),
      ),
    ],
    moves: CROSSBOW,
  }),
  "unit.robbers.chief": human({
    parts: body("Barbarian", "Barbarian_Head", "Barbarian_Cape", "2H_Axe"),
    paint: [
      ...cloth(BLUE, LEATHER),
      ...cloth(RED, "faction"),
      ...steel("#5a524a"),
      ["#d0d8db", GOLD],
      [HAIR.beard, "#7c2f1c"],
    ],
    extra: [...patch, ...boulders("#5a524a"), ...sack(1.25)],
    size: [1.44, 1.32],
    moves: TWO_HANDS,
  }),
};
