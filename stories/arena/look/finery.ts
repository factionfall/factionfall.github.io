// Which people wears which small things, on top of everything else: the pieces are in fineryPieces.ts, and here is what only one
// people has. Whoever is made of stone has no belt, but is painted all the same.
import type { PartDef } from "../../../src/story/figure.ts";
import type { ModelDef } from "../../../src/story/model.ts";
import { inCloth, inLeather, inPlate, type Style } from "./fineryPieces.ts";
import { inChains, inHides, inRags } from "./fineryWild.ts";
import { ball, limb, sides, tube } from "./forms.ts";
import { GOLD, HAIR } from "./peoples.ts";

type Wear = (rank: number) => readonly PartDef[];
type People = {
  /** By the body in the kit. */
  readonly worn: Readonly<Record<string, Wear>>;
  /** What all of them have. */
  readonly own?: (rank: number, def: ModelDef) => readonly PartDef[];
  /** Roles that wear nothing. */
  readonly bare?: readonly string[];
};

const dressed = (style: Style): Record<string, Wear> => ({
  Knight_Body: (rank) => inPlate(style, rank),
  Mage_Body: (rank) => inCloth(style, rank),
  Rogue_Body: (rank) => inLeather(style, rank),
  Barbarian_Body: (rank) => inLeather(style, rank),
});

/** The same for everybody, whatever body the kit gives them. */
const all = (wear: Wear, ...bodies: readonly string[]): Record<string, Wear> =>
  Object.fromEntries(bodies.map((name) => [`${name}_Body`, wear]));
const BODIES = ["Knight", "Mage", "Rogue", "Barbarian"];
const BONES = ["Minion", "Warrior", "Rogue", "Mage"].map((name) => `Skeleton_${name}`);

const HUMAN: Style = {
  ...{ metal: "#c9ced6", trim: GOLD, leather: "#6b4a33", dark: "#3d2c22", paper: "#efe4c4", gem: "#8fd8ff" },
};
const DWARF: Style = {
  ...{
    metal: "#a9b0b8",
    trim: "#d98a3d",
    leather: "#5a3a26",
    dark: "#2f2420",
    paper: "#d9c9a0",
    gem: "#6fe3ff",
  },
};
const DROW: Style = {
  ...{
    metal: "#cfd6e6",
    trim: "#e9edf5",
    leather: "#33264a",
    dark: "#1b1428",
    paper: "#b9a8d8",
    gem: "#d06bff",
  },
};

/** The vampire dresses for the evening. */
const NOBLE: Style = {
  ...{
    metal: "#c4c9d4",
    trim: "#d9b25a",
    leather: "#2a2024",
    dark: "#141014",
    paper: "#d8ccb0",
    gem: "#e0283c",
  },
};

/** The beard is the pride of a dwarf: rings around it, braids beside it from the second rank on, a rune stone for the best. */
const braided = (rank: number, { paint = [] }: ModelDef): PartDef[] => {
  const mane = paint.find(([from]) => from === HAIR.beard)?.[1] ?? "#928a82";
  return [
    tube("head", DWARF.metal, [0, -0.15, 0.465], [0, -0.21, 0.475], [0.2, 0.185]),
    tube("head", DWARF.metal, [0, -0.32, 0.495], [0, -0.37, 0.505], [0.125, 0.11]),
    ...(rank > 1
      ? sides((side) => [
          limb("head", mane, [side * 0.27, 0.04, 0.4], [side * 0.34, -0.36, 0.46], [0.09, 0.05]),
          tube("head", DWARF.metal, [side * 0.31, -0.2, 0.437], [side * 0.32, -0.26, 0.446], [0.085, 0.08]),
          ball("head", DWARF.metal, [side * 0.345, -0.39, 0.465], [0.045, 0.045, 0.045]),
        ])
      : []),
    ...(rank > 2 ? [ball("head", DWARF.gem, [0, -0.18, 0.645], [0.055, 0.07, 0.03])] : []),
  ];
};

/** A spider of silver that holds the collar, with a stone for a body from the second rank on. */
const spider = (rank: number): PartDef[] => [
  ball("chest", rank > 1 ? DROW.gem : DROW.metal, [0, 0.13, 0.4], [0.05, 0.065, 0.035]),
  ball("chest", DROW.metal, [0, 0.21, 0.39], [0.032, 0.032, 0.03]),
  ...sides((side) =>
    [0.1, 0.035, -0.03, -0.1].flatMap((y) => [
      limb(
        "chest",
        DROW.metal,
        [side * 0.03, 0.14 + y * 0.3, 0.4],
        [side * 0.12, 0.16 + y, 0.41],
        [0.013, 0.012],
      ),
      limb(
        "chest",
        DROW.metal,
        [side * 0.12, 0.16 + y, 0.41],
        [side * 0.17, 0.12 + y * 1.5, 0.37],
        [0.012, 0.006],
      ),
    ]),
  ),
  // Nobody needs a second dagger more than they do
  ...(rank > 1
    ? [
        limb("hips", DROW.metal, [0.46, 0.04, -0.12], [0.5, -0.32, -0.22], [0.045, 0.012]),
        limb("hips", DROW.dark, [0.455, 0.06, -0.11], [0.44, 0.2, -0.08], [0.028, 0.032]),
        ball("hips", DROW.gem, [0.44, 0.22, -0.08], [0.036, 0.036, 0.036]),
      ]
    : []),
];

const PEOPLES: Readonly<Record<string, People>> = {
  humans: { worn: dressed(HUMAN) },
  dwarves: { worn: dressed(DWARF), own: braided, bare: ["golem"] },
  orcs: { worn: all(inHides, ...BODIES) },
  necromancers: { worn: { ...all(inRags, ...BONES), Rogue_Body: (rank) => inLeather(NOBLE, rank) } },
  demons: { worn: all(inChains, ...BODIES, "Skeleton_Mage") },
  darkelves: { worn: dressed(DROW), own: spider, bare: ["obsidian"] },
};

/** Whoever belongs to one of these peoples, leaders and merged ones as well, is painted and wears more. */
export const finer = (figures: Readonly<Record<string, ModelDef>>): Record<string, ModelDef> => {
  // Forms of the same rank share their figure
  const known = new Map<ModelDef, ModelDef>();
  return Object.fromEntries(
    Object.entries(figures).map(([key, def]) => {
      const [kind, name = "", role = "", form = ""] = key.split(".");
      const people = kind === "unit" ? PEOPLES[name] : undefined;
      if (!people) return [key, def];
      const rank = Number.parseInt(form, 10) || 1;
      const body = def.parts.find((part) => people.worn[part]);
      const more = people.bare?.includes(role)
        ? []
        : [...((body && people.worn[body]?.(rank)) || []), ...(people.own?.(rank, def) ?? [])];
      const made = known.get(def) ?? { ...def, painted: true, extra: [...(def.extra ?? []), ...more] };
      known.set(def, made);
      return [key, made];
    }),
  );
};
