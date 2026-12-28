// What makes the nine roles that can be recruited differ in outline, whatever they hold: proportions, and something on
// head, shoulders, back or hips that grows with the rank. Each faction makes it in its own style. Those who have merged have shapes of
// their own (forms.ts).
import type { Paint, PartDef } from "../../../src/story/figure.ts";
import type { ModelDef } from "../../../src/story/model.ts";
import type { Colour } from "../../../src/story/types.ts";
import { armies } from "../factions/units.ts";
import { ball, box, limb, plate, ring, sides, tube } from "./forms.ts";
import { GOLD } from "./peoples.ts";

type Style = {
  readonly metal: Colour;
  readonly trim: Colour;
  readonly cloth: Colour;
  /** Of a colossus. */
  readonly arms: Colour;
  /** One side: a pad on the shoulder, 1 = as wide as the head of a child. */
  readonly pad: (side: 1 | -1, big: number, style: Style) => readonly PartDef[];
  /** On the head, from front to back. */
  readonly crest: (big: number, style: Style) => readonly PartDef[];
  /** Who shoots far without a staff has something to shoot with on the back. */
  readonly loads?: true;
};

const STYLES: Readonly<Record<string, Style>> = {
  // Round plates and plumes
  humans: {
    ...{ metal: "#c9ced6", trim: GOLD, cloth: "#f0e6c8", arms: "#aab6bd" },
    pad: (side, big, { metal, trim }) => [
      ball("chest", metal, [side * 0.5, 0.24, 0], [0.3 * big, 0.24 * big, 0.32 * big]),
      ball("chest", trim, [side * 0.5, 0.24 + 0.2 * big, 0], [0.12 * big, 0.09 * big, 0.13 * big]),
    ],
    crest: (big) =>
      [0, 1, 2, 3].map((at) =>
        ball(
          "head",
          "faction",
          [0, 0.98 + big * (0.16 - at * 0.05), 0.2 - at * 0.26],
          [0.1, 0.24 * big, 0.2 + at * 0.02],
        ),
      ),
  },
  // Hide, bone and a tuft of hair
  orcs: {
    ...{ metal: "#6d675f", trim: "#f5ecd2", cloth: "#6b4a33", arms: "#5f8f86" },
    pad: (side, big, { cloth, trim }) => [
      ball("chest", cloth, [side * 0.5, 0.22, 0], [0.3 * big, 0.22 * big, 0.34 * big]),
      ...[-1, 0, 1].map((at) =>
        limb(
          "chest",
          trim,
          [side * 0.56, 0.3, at * 0.16],
          [side * (0.62 + 0.3 * big), 0.42 + 0.3 * big, at * 0.3],
          [0.08 * big, 0.01],
        ),
      ),
    ],
    crest: (big) =>
      [0, 1, 2, 3, 4].map((at) =>
        limb(
          "head",
          at % 2 ? "faction" : "#2b2320",
          [0, 0.92 - at * 0.05, 0.28 - at * 0.2],
          [0, 1.02 + 0.42 * big - at * 0.08, 0.2 - at * 0.3],
          [0.12, 0.02],
        ),
      ),
    loads: true,
  },
  // Blades that point up
  darkelves: {
    ...{ metal: "#4a3b78", trim: "#d8b0ff", cloth: "#241f33", arms: "#3a3258" },
    pad: (side, big, { metal, trim }) => [
      plate(
        "chest",
        metal,
        [side * 0.3, 0.2, 0.3],
        [side * 0.3, 0.2, -0.3],
        [side * (0.5 + 0.5 * big), 0.3 + 0.5 * big, -0.1],
      ),
      plate(
        "chest",
        trim,
        [side * 0.34, 0.12, 0.24],
        [side * 0.34, 0.12, -0.24],
        [side * (0.5 + 0.4 * big), 0.14 + 0.2 * big, 0],
      ),
      ball("chest", metal, [side * 0.42, 0.18, 0], [0.18, 0.12, 0.26]),
    ],
    crest: (big, { trim }) => [
      limb("head", "#efedf7", [0, 0.86, -0.3], [0, 1.0 + 0.3 * big, -0.55], [0.16, 0.14]),
      limb("head", "#efedf7", [0, 1.0 + 0.3 * big, -0.54], [0, 0.45 - 0.35 * big, -0.95], [0.15, 0.02]),
      ball("head", trim, [0, 0.95, -0.38], [0.18, 0.08, 0.16]),
    ],
    loads: true,
  },
  // Glowing horn
  demons: {
    ...{ metal: "#3a1518", trim: "#ffb04a", cloth: "#2b1a1c", arms: "#8f2a20" },
    pad: (side, big, { metal, trim }) => [
      ball("chest", metal, [side * 0.48, 0.2, 0], [0.26 * big, 0.2 * big, 0.3 * big]),
      limb(
        "chest",
        trim,
        [side * 0.55, 0.24, 0.05],
        [side * (0.7 + 0.35 * big), 0.2 + 0.15 * big, 0.1],
        [0.13 * big, 0.09 * big],
      ),
      limb(
        "chest",
        trim,
        [side * (0.69 + 0.35 * big), 0.2 + 0.15 * big, 0.1],
        [side * (0.7 + 0.35 * big), 0.4 + 0.5 * big, 0.12],
        [0.09 * big, 0.01],
      ),
    ],
    crest: (big, { trim }) =>
      [0, 1, 2, 3].map((at) =>
        limb(
          "head",
          at % 2 ? trim : "#ff6a2a",
          [0, 0.9 - at * 0.06, 0.25 - at * 0.2],
          [0, 1.12 + (at === 1 ? 0.6 : 0.4) * big - at * 0.08, 0.05 - at * 0.28],
          [0.15, 0.01],
        ),
      ),
  },
  // Square and riveted
  dwarves: {
    ...{ metal: "#5f728c", trim: GOLD, cloth: "#6b4a33", arms: "#8d8a86" },
    pad: (side, big, { metal, trim }) => [
      box("chest", metal, [side * (0.4 + 0.12 * big), 0.22, 0], [0.17 * big, 0.19 * big, 0.3 * big]),
      box("chest", trim, [side * (0.4 + 0.12 * big), 0.22 + 0.2 * big, 0], [0.19 * big, 0.04, 0.32 * big]),
    ],
    crest: (big, { trim }) => [
      box("head", trim, [0, 0.96, 0], [0.07, 0.06 + 0.1 * big, 0.42]),
      ...sides((side) =>
        [0, 1, 2].map((at) =>
          plate(
            "head",
            at % 2 ? "faction" : "#f6f1e4",
            [side * 0.48, 0.62 + at * 0.12, 0.05],
            [side * (0.62 + 0.24 * big), 0.8 + at * 0.24 + 0.24 * big, -0.25],
            [side * 0.5, 0.74 + at * 0.12, -0.16],
          ),
        ),
      ),
    ],
    loads: true,
  },
  // Bones and cold light
  necromancers: {
    ...{ metal: "#4a4643", trim: "#7dffe6", cloth: "#2a3140", arms: "#e6dcc4" },
    pad: (side, big, { metal, trim }) => [
      ball("chest", "#e6dcc4", [side * 0.52, 0.28, 0.02], [0.21 * big, 0.21 * big, 0.23 * big]),
      box(
        "chest",
        "#e6dcc4",
        [side * 0.52, 0.28 - 0.18 * big, 0.12 * big],
        [0.12 * big, 0.08 * big, 0.12 * big],
      ),
      ...[-1, 1].map((at) =>
        ball(
          "chest",
          trim,
          [side * 0.52 + at * 0.08 * big, 0.3, 0.02 + 0.21 * big],
          [0.045 * big, 0.055 * big, 0.03],
        ),
      ),
      ball("chest", metal, [side * 0.44, 0.12, 0], [0.24, 0.1, 0.28]),
    ],
    crest: (big, { trim }) =>
      [0, 1, 2].map((at) =>
        limb(
          "head",
          at === 1 ? trim : "#e6dcc4",
          [0, 0.94 - at * 0.08, 0.1 - at * 0.24],
          [0, 1.1 + 0.35 * big - at * 0.1, -0.1 - at * 0.34],
          [0.09, 0.01],
        ),
      ),
  },
};

/** Down to the ground, wider below: nobody sees feet. */
const robe = ({ cloth, trim }: Style, big: number, paint: Paint = "faction"): PartDef[] => [
  tube("hips", paint, [0, 0.22, 0], [0, -0.34, 0], [0.41, 0.5 + 0.08 * big]),
  tube("hips", trim, [0, -0.33, 0], [0, -0.39, 0], [0.52 + 0.08 * big, 0.54 + 0.08 * big]),
  plate(
    "hips",
    cloth,
    [-0.15, 0.2, 0.43],
    [0.15, 0.2, 0.43],
    [0.2, -0.32, 0.58 + 0.07 * big],
    [-0.2, -0.32, 0.58 + 0.07 * big],
  ),
];
/** Stands up behind the head. */
const collar = ({ cloth, trim }: Style, big: number): PartDef[] =>
  sides((side) => [
    plate(
      "chest",
      cloth,
      [0, 0.1, -0.42],
      [side * 0.45, 0.14, -0.25],
      [side * (0.55 + 0.25 * big), 0.45 + 0.55 * big, -0.4],
      [0, 0.35 + 0.35 * big, -0.62],
    ),
    limb(
      "chest",
      trim,
      [side * (0.55 + 0.25 * big), 0.45 + 0.55 * big, -0.4],
      [0, 0.35 + 0.35 * big, -0.62],
      [0.04, 0.04],
    ),
  ]);
/** Float around the shoulders. */
const orbs = ({ trim }: Style, count: number): PartDef[] =>
  ring(count, (x, z) => [ball("chest", trim, [x * 1.02, 0.85, z * 1.02 - 0.1], [0.11, 0.11, 0.11])]);
const quiver = ({ cloth, trim }: Style, big: number): PartDef[] => [
  tube("chest", cloth, [0.28, -0.4, -0.45], [-0.26, 0.42 + 0.1 * big, -0.5], [0.14, 0.17 + 0.03 * big]),
  tube(
    "chest",
    trim,
    [-0.22, 0.36 + 0.1 * big, -0.5],
    [-0.27, 0.44 + 0.1 * big, -0.5],
    [0.19 + 0.03 * big, 0.19 + 0.03 * big],
  ),
  ...[-1, 0, 1].map((at) =>
    limb(
      "chest",
      "#8a6a45",
      [-0.26 + at * 0.08, 0.4, -0.5 + at * 0.05],
      [-0.46 + at * 0.14, 0.95 + 0.22 * big, -0.54 + at * 0.12],
      [0.025, 0.025],
    ),
  ),
  ...[-1, 0, 1].map((at) =>
    plate(
      "chest",
      "faction",
      [-0.42 + at * 0.13, 0.72 + 0.22 * big, -0.54 + at * 0.1],
      [-0.6 + at * 0.14, 1.02 + 0.22 * big, -0.54 + at * 0.12],
      [-0.34 + at * 0.14, 1.08 + 0.22 * big, -0.54 + at * 0.12],
    ),
  ),
];
/** A pole on the back with a long pennant that streams behind. */
const pennant = ({ trim }: Style, big: number): PartDef[] => {
  const top = 1.25 + 0.4 * big;
  const cloth = (from: number, to: number, high: number): PartDef =>
    plate(
      "chest",
      "faction",
      [0.3, top - 0.02, from],
      [0.3 + (to - from) * 0.1, top - 0.1, to],
      [0.3, top - high, from],
    );
  return [
    limb("chest", "#6b4a33", [0.3, -0.4, -0.4], [0.3, top, -0.45], [0.045, 0.04]),
    limb("chest", trim, [0.3, top, -0.45], [0.3, top + 0.26, -0.45], [0.09, 0.01]),
    cloth(-0.45, -1.15 - 0.45 * big, 0.5),
    // And a scarf around the neck
    tube("chest", "faction", [0, 0.16, 0], [0, 0.32, 0], [0.42, 0.36]),
  ];
};
/** More on the back than one should carry. */
const pack = ({ cloth, metal, trim }: Style, big: number): PartDef[] => [
  box("chest", cloth, [0, 0.02, -0.66], [0.44, 0.42 + 0.06 * big, 0.26]),
  tube("chest", "faction", [-0.5, 0.58 + 0.08 * big, -0.62], [0.5, 0.58 + 0.08 * big, -0.62], [0.17, 0.17]),
  ...sides((side) => [
    box("chest", trim, [side * 0.24, 0.02, -0.93], [0.05, 0.42, 0.02]),
    ball("chest", metal, [side * 0.52, -0.18, -0.6], [0.17, 0.2, 0.19]),
  ]),
  ...(big > 1 ? [tube("chest", metal, [0.2, 0.7, -0.62], [0.2, 0.95 + 0.2 * big, -0.62], [0.13, 0.13])] : []),
];
/** Cloth in front and behind, from the belt down. */
const tabard = ({ trim }: Style): PartDef[] =>
  [0.42, -0.42].flatMap((z) => [
    plate(
      "hips",
      "faction",
      [-0.2, 0.14, z],
      [0.2, 0.14, z],
      [0.24, -0.28, z * 1.2],
      [0, -0.38, z * 1.25],
      [-0.24, -0.28, z * 1.2],
    ),
    box("hips", trim, [0, 0.14, z], [0.24, 0.045, 0.03]),
  ]);
/** Arms like tree trunks, down to the knees. */
const trunks = ({ arms, metal }: Style, big: number): PartDef[] =>
  ["l", "r"].flatMap((side) => [
    ball(`upperarm.${side}`, arms, [0, 0.06, 0], [0.26, 0.28, 0.26]),
    limb(`lowerarm.${side}`, arms, [0, -0.04, 0], [0, 0.3, 0], [0.18, 0.27 + 0.03 * big]),
    tube(`lowerarm.${side}`, metal, [0, 0.12, 0], [0, 0.24, 0], [0.26 + 0.03 * big, 0.29 + 0.03 * big]),
  ]);

type Shape = {
  /** Percent of what the figure has without it. */
  readonly wide?: number;
  readonly high?: number;
  readonly head?: number;
  readonly extra: (style: Style, big: number, rank: number) => readonly PartDef[];
};
const pads = (style: Style, big: number) => sides((side) => style.pad(side, big, style));
const caster: Shape = {
  high: 104,
  extra: (style, big, rank) => [...robe(style, big), ...(rank > 1 ? collar(style, big) : [])],
};
/** In the order of `armies`. */
const SHAPES: readonly Shape[] = [
  {
    extra: (style, big, rank) => [
      ...style.crest(big * 0.8, style),
      ...(rank > 1 ? style.pad(1, big * 0.8, style) : []),
    ],
  },
  { wide: 92, high: 102, extra: quiver },
  { wide: 122, high: 94, head: 86, extra: (style, big) => pads(style, 0.9 + 0.25 * big) },
  caster,
  {
    ...{ wide: 108, high: 112, head: 84 },
    extra: (style, big, rank) => [
      ...pads(style, 0.7 + 0.3 * big),
      ...tabard(style),
      ...(rank > 1 ? style.crest(big, style) : []),
    ],
  },
  { wide: 88, high: 108, head: 94, extra: pennant },
  { wide: 112, high: 92, extra: pack },
  { ...caster, extra: (style, big, rank) => [...caster.extra(style, big, rank), ...orbs(style, 2 + rank)] },
  { wide: 112, head: 82, extra: (style, big) => [...trunks(style, big), ...tabard(style)] },
];
const FAR = 7;
/** For whoever shoots far with a weapon: light armour, heavy load. */
const LOADED: Shape = {
  high: 104,
  extra: (style, big, rank) => [...pack(style, big), ...(rank > 1 ? pads(style, 0.75) : [])],
};
/** They carry something of this kind already. */
const AS_THEY_ARE: readonly string[] = ["orcs.brewer"];

/** `figures`: all that can be recruited, by key. */
export const shaped = (figures: Readonly<Record<string, ModelDef>>): Record<string, ModelDef> => {
  // Forms of the same rank share their figure
  const known = new Map<ModelDef, ModelDef>();
  return Object.fromEntries(
    Object.entries(figures).map(([key, def]) => {
      const [, faction = "", kind = "", form = ""] = key.split(".");
      const id = `${faction}.${kind}`;
      const style = STYLES[faction];
      const role = (armies[faction] ?? []).indexOf(id);
      const shape = role === FAR && style?.loads ? LOADED : SHAPES[role];
      if (!style || !shape || AS_THEY_ARE.includes(id)) return [key, def];
      const rank = Number.parseInt(form, 10) || 1;
      const { wide = 100, high = 100, head = 100, extra } = shape;
      const [across, up] = def.size ?? [1, 1];
      const made = known.get(def) ?? {
        ...def,
        size: [(across * wide) / 100, (up * high) / 100] satisfies [number, number],
        head: ((def.head ?? 1) * head) / 100,
        extra: [...(def.extra ?? []), ...extra(style, 0.55 + 0.3 * rank, rank)],
      };
      known.set(def, made);
      return [key, made];
    }),
  );
};
