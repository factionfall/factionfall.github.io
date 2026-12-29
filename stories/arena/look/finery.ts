// The small things that make a figure worth a second look: buckles, rivets, straps, pouches, trimmed cloth. By what somebody
// wears, so that every rank has them, and more of them with each rank. The humans are the first, as a sample.
// Places as in story/model.ts: seen from a joint, [right, up, forward].
import type { PartDef } from "../../../src/story/figure.ts";
import type { ModelDef } from "../../../src/story/model.ts";
import type { Colour } from "../../../src/story/types.ts";
import { ball, box, limb, plate, ring, sides, tube } from "./forms.ts";
import { GOLD } from "./peoples.ts";

const LEATHER: Colour = "#6b4a33";
const DARK: Colour = "#3d2c22";
const STEEL: Colour = "#c9ced6";
const PAPER: Colour = "#efe4c4";

const each = (make: (side: "l" | "r", out: 1 | -1) => readonly PartDef[]): PartDef[] => [
  ...make("l", 1),
  ...make("r", -1),
];

const belt = (wide: number, metal: Colour): PartDef[] => [
  tube("hips", LEATHER, [0, 0.06, 0], [0, 0.17, 0], [wide, wide * 0.97]),
  box("hips", metal, [0, 0.115, wide * 0.98], [0.1, 0.075, 0.03]),
  box("hips", DARK, [0, 0.115, wide * 0.98 + 0.03], [0.05, 0.035, 0.012]),
];
const pouch = (out: 1 | -1, z: number): PartDef[] => [
  box("hips", LEATHER, [out * 0.4, -0.02, z], [0.075, 0.11, 0.12]),
  box("hips", DARK, [out * 0.42, 0.06, z], [0.075, 0.045, 0.13]),
  ball("hips", GOLD, [out * 0.5, 0.03, z], [0.025, 0.025, 0.025]),
];
/** Rivets around the wrists and a turned-down edge on the boots. */
const cuffs = (metal: Colour, boots: Colour): PartDef[] =>
  each((side) => [
    tube(`lowerarm.${side}`, metal, [0, 0.2, 0], [0, 0.27, 0], [0.155, 0.165]),
    tube(`lowerarm.${side}`, DARK, [0, 0.05, 0], [0, 0.085, 0], [0.145, 0.148]),
    tube(`lowerleg.${side}`, boots, [0, -0.02, 0], [0, 0.05, 0], [0.165, 0.14]),
  ]);

const inPlate = (rank: number): PartDef[] => [
  ...belt(0.41, GOLD),
  ...cuffs(STEEL, STEEL),
  ...pouch(-1, 0.12),
  // Collar of steel with rivets, and a strap across the chest
  tube("chest", STEEL, [0, 0.2, 0.02], [0, 0.3, 0.02], [0.34, 0.28]),
  ...ring(8, (x, z) => [ball("chest", GOLD, [x * 0.325, 0.235, z * 0.325 + 0.02], [0.025, 0.025, 0.025])]),
  // Plates that hang from the belt
  ...sides((side) => [
    plate(
      "hips",
      STEEL,
      [side * 0.12, 0.07, 0.42],
      [side * 0.4, 0.07, 0.26],
      [side * 0.42, -0.16, 0.3],
      [side * 0.27, -0.24, 0.42],
      [side * 0.13, -0.16, 0.48],
    ),
    ball("hips", GOLD, [side * 0.27, 0.02, 0.38], [0.03, 0.03, 0.03]),
  ]),
  // Knees
  ...(rank > 1 ? each((side) => [ball(`lowerleg.${side}`, STEEL, [0, 0, 0.1], [0.11, 0.1, 0.08])]) : []),
  // A badge on the chest
  ...(rank > 2
    ? [
        plate("spine", GOLD, [0, 0.42, 0.4], [0.1, 0.3, 0.41], [0, 0.14, 0.41], [-0.1, 0.3, 0.41]),
        ball("spine", "faction", [0, 0.3, 0.41], [0.045, 0.055, 0.03]),
      ]
    : []),
];

const inLeather = (rank: number): PartDef[] => [
  ...belt(0.42, STEEL),
  ...cuffs(LEATHER, DARK),
  ...sides((side) => pouch(side, 0.1)),
  // A strap from the shoulder to the hip, with bolts in it
  limb("spine", LEATHER, [0.3, 0.42, 0.3], [-0.32, 0.0, 0.34], [0.05, 0.05]),
  ...[0.2, 0.4, 0.6, 0.8].map((at) =>
    limb(
      "spine",
      STEEL,
      [0.3 - 0.62 * at, 0.36 - 0.42 * at, 0.36 + 0.02 * at],
      [0.36 - 0.62 * at, 0.5 - 0.42 * at, 0.38 + 0.02 * at],
      [0.022, 0.018],
    ),
  ),
  ...(rank > 1
    ? [
        // A dagger
        limb("hips", DARK, [-0.44, 0.06, -0.12], [-0.48, -0.28, -0.2], [0.05, 0.02]),
        limb("hips", GOLD, [-0.43, 0.08, -0.11], [-0.42, 0.2, -0.09], [0.03, 0.035]),
      ]
    : []),
  ...(rank > 2 ? each((side) => [ball(`lowerleg.${side}`, STEEL, [0, 0, 0.1], [0.1, 0.1, 0.07])]) : []),
];

const inCloth = (rank: number): PartDef[] => [
  ...belt(0.44, GOLD),
  ...cuffs(GOLD, LEATHER),
  // A stole with a hem, a book at the hip, and beads
  ...sides((side) => [
    plate(
      "spine",
      "faction",
      [side * 0.12, 0.5, 0.36],
      [side * 0.25, 0.5, 0.33],
      [side * 0.27, -0.02, 0.41],
      [side * 0.13, -0.02, 0.43],
    ),
    box("spine", GOLD, [side * 0.2, 0.0, 0.42], [0.075, 0.025, 0.015]),
    box("spine", GOLD, [side * 0.2, 0.09, 0.415], [0.07, 0.012, 0.012]),
  ]),
  box("hips", LEATHER, [0.47, -0.04, 0.05], [0.05, 0.13, 0.11]),
  box("hips", PAPER, [0.475, -0.04, 0.055], [0.035, 0.115, 0.115]),
  ...[0, 1, 2, 3].map((at) =>
    ball("hips", GOLD, [-0.3 - at * 0.035, 0.03 - at * 0.075, 0.34 - at * 0.02], [0.028, 0.028, 0.028]),
  ),
  ...(rank > 1
    ? [
        ball("chest", GOLD, [0, 0.12, 0.36], [0.07, 0.07, 0.035]),
        ball("chest", "#8fd8ff", [0, 0.12, 0.385], [0.042, 0.042, 0.03]),
      ]
    : []),
  ...(rank > 2
    ? ring(10, (x, z) => [ball("chest", GOLD, [x * 0.33, 0.27, z * 0.3], [0.03, 0.03, 0.03])])
    : []),
];

const WORN: readonly (readonly [string, (rank: number) => readonly PartDef[]])[] = [
  ["Knight_Body", inPlate],
  ["Mage_Body", inCloth],
  ["Rogue_Body", inLeather],
  ["Barbarian_Body", inLeather],
];
/** Their figures are painted. */
const PEOPLE = "unit.humans.";

/** On top of everything else: whoever belongs to these people, leaders and merged ones as well. */
export const finer = (figures: Readonly<Record<string, ModelDef>>): Record<string, ModelDef> => {
  // Forms of the same rank share their figure
  const known = new Map<ModelDef, ModelDef>();
  return Object.fromEntries(
    Object.entries(figures).map(([key, def]) => {
      if (!key.startsWith(PEOPLE)) return [key, def];
      const rank = Number.parseInt(key.split(".")[3] ?? "", 10) || 1;
      const worn = WORN.find(([part]) => def.parts.includes(part));
      const made = known.get(def) ?? {
        ...def,
        painted: true,
        extra: [...(def.extra ?? []), ...(worn?.[1](rank) ?? [])],
      };
      known.set(def, made);
      return [key, made];
    }),
  );
};
