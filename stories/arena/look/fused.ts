// Those who two others have become (factions/fused.ts): they look like one of the two at its best, larger, and everybody of a
// role wears the same sign, whatever the faction. So a herald is known by the banner on its back, a bulwark by the plates
// around its shoulders, a striker by what glows in its fists. A legend wears two of these signs and a crown, a titan all of them.
import type { PartDef, Vec } from "../../../src/story/figure.ts";
import type { HaloDef, ModelDef } from "../../../src/story/model.ts";
import type { Colour } from "../../../src/story/types.ts";
import { FACTIONS } from "../factions/fused.ts";
import { armies } from "../factions/units.ts";
import { both, GOLD, shine } from "./peoples.ts";
import { crown } from "./unlocked.ts";

const [GUARD, CASTER, CHAMPION, COLOSSUS] = [2, 3, 4, 8];

/** The colour of their magic. */
const GLOW: Record<(typeof FACTIONS)[number], Colour> = {
  humans: "#ffe28a",
  orcs: "#9cf07a",
  darkelves: "#c98aff",
  demons: "#ff6a2a",
  dwarves: "#6fd6ff",
  necromancers: "#5affd6",
};

/** High above the head, in the colour of the faction. */
const banner = (high: number): PartDef[] => [
  {
    ...{ shape: "limb", bone: "chest", paint: "#6b4a33", width: [0.05, 0.05] },
    ...{ from: [0, -0.35, -0.42], to: [0, high, -0.5] },
  },
  { shape: "ball", bone: "chest", paint: GOLD, at: [0, high + 0.06, -0.5], size: [0.11, 0.14, 0.11] },
  {
    ...{ shape: "limb", bone: "chest", paint: GOLD, width: [0.045, 0.045] },
    ...{ from: [-0.5, high - 0.12, -0.5], to: [0.5, high - 0.12, -0.5] },
  },
  {
    ...{ shape: "plate", bone: "chest", paint: "faction" },
    points: [
      ...([
        [-0.46, high - 0.14, -0.52],
        [0.46, high - 0.14, -0.52],
        [0.46, high - 1.0, -0.62],
        [0, high - 0.78, -0.6],
        [-0.46, high - 1.0, -0.62],
      ] satisfies Vec[]),
    ],
  },
];
/** Two on each side, one over the other. */
const plates = (paint: Colour): PartDef[] =>
  [-1, 1].flatMap((side): PartDef[] => [
    { shape: "ball", bone: "chest", paint, at: [side * 0.52, 0.3, 0], size: [0.32, 0.16, 0.36] },
    { shape: "ball", bone: "chest", paint, at: [side * 0.64, 0.12, 0], size: [0.24, 0.14, 0.3] },
    { shape: "ball", bone: "chest", paint: "faction", at: [side * 0.56, 0.44, 0], size: [0.12, 0.1, 0.12] },
  ]);
const fists = (paint: Colour): PartDef[] => [
  ...["handslot.l", "handslot.r"].map((bone): PartDef => {
    return { shape: "ball", bone, paint, at: [0, 0, 0], size: [0.2, 0.2, 0.2] };
  }),
  ...both({
    ...{ shape: "limb", bone: "chest", paint, width: [0.1, 0.01] },
    ...{ from: [0.4, 0.25, -0.1], to: [0.72, 0.75, -0.25] },
  }),
];
const burning = (colour: Colour): HaloDef[] => [
  ...shine(colour, [0, 0, 0], "handslot.r", 1.1),
  ...shine(colour, [0, 0, 0], "handslot.l", 1.1),
];

type Sign = {
  /** Hits from two hexes away with what it holds: nothing flies. */
  readonly reach?: true;
  /** Whose figure it is. */
  readonly from: number;
  readonly size: number;
  readonly extra: (glow: Colour) => readonly PartDef[];
  readonly halos?: (glow: Colour) => readonly HaloDef[];
};
/** In the order of factions/fused.ts. */
const SIGNS: readonly Sign[] = [
  { from: CASTER, size: 1.14, extra: () => banner(1.75) },
  { from: GUARD, size: 1.2, extra: () => plates(GOLD) },
  { from: CHAMPION, size: 1.16, extra: fists, halos: burning, reach: true },
  { from: CASTER, size: 1.34, extra: () => [...banner(1.75), ...plates(GOLD), ...crown(GOLD)] },
  {
    ...{ from: CHAMPION, size: 1.32, halos: burning, reach: true },
    extra: (glow) => [...banner(1.75), ...fists(glow), ...crown(glow)],
  },
  {
    from: GUARD,
    size: 1.38,
    extra: (glow) => [...plates(glow), ...fists(glow), ...crown(GOLD)],
    halos: burning,
  },
  {
    ...{ from: COLOSSUS, size: 1.12, reach: true },
    extra: (glow) => [...banner(1.9), ...plates(GOLD), ...fists(glow), ...crown(glow)],
    halos: (glow) => [...burning(glow), ...shine(glow, [0, 0.1, 0.5], "chest", 1.6)],
  },
];
const BASIC = 9;

/** `figures`: everybody else, by key. */
export const fusedLooks = (figures: Readonly<Record<string, ModelDef>>): Record<string, ModelDef> =>
  Object.fromEntries(
    FACTIONS.flatMap((faction) =>
      SIGNS.map(({ from, size, extra, halos, reach }, index): [string, ModelDef] => {
        const army = armies[faction] ?? [];
        const parent = figures[`unit.${army[from]}.3`];
        if (!parent) throw new Error(`Nobody looks like role ${from} of ${faction}`);
        const [wide, high] = parent.size ?? [1, 1];
        const glow = GLOW[faction];
        return [
          `unit.${army[BASIC + index]}`,
          {
            ...{ ...parent, ...(reach && { reach }) },
            size: [wide * size, high * size],
            extra: [...(parent.extra ?? []), ...extra(glow)],
            halos: [...(parent.halos ?? []), ...(halos?.(glow) ?? [])],
          },
        ];
      }),
    ),
  );

/** Sounds and effects by kind: those who have merged have what the one of the two has whom they look like. */
export const asBefore = <Def>(defs: Readonly<Record<string, Def>>): Record<string, Def> =>
  Object.fromEntries(
    FACTIONS.flatMap((faction) =>
      SIGNS.flatMap(({ from }, index): [string, Def][] => {
        const army = armies[faction] ?? [];
        const def = defs[army[from] ?? ""];
        return def ? [[army[BASIC + index] ?? "", def]] : [];
      }),
    ),
  );
