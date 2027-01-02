// What stands in the settlements of the campaign. Seen from the front and above, about 3 wide, in the colours of humans; the other
// peoples only paint them differently (`peoples`) and have a monument of their own.
import type { Paint, PartDef, Vec } from "../../../src/story/figure.ts";
import type { ThingDef } from "../../../src/story/model.ts";
import type { BuildingLook, TownLook } from "../../../src/story/town.ts";
import type { Colour } from "../../../src/story/types.ts";
import { ball, box, limb, plate, ring, sides, tube } from "./forms.ts";
import { GOLD } from "./peoples.ts";
import { goat } from "./toys.ts";

const NO = "";
// These four become something else with other peoples
const [WALL, BEAM, STONE, PALE]: Colour[] = ["#e8dcc0", "#7a5230", "#9aa0a8", "#f4ead2"] as const;
const [wall, beam, stone, pale] = [WALL, BEAM, STONE, PALE] as [Colour, Colour, Colour, Colour];
const [DARK, GLOW, STRAW, RED] = ["#33241c", "#ffd27a", "#e2bd62", "#d83a3a"] as const;

/** A roof from the left to the right, and the wall below its ends. `wide`, `deep`: half of what it covers. */
const roof = (paint: Paint, [x, y, z]: Vec, wide: number, high: number, deep: number): PartDef[] => {
  const out = 0.16;
  return [
    ...sides((side) => [
      plate(
        NO,
        paint,
        [x - wide - out, y + high, z],
        [x + wide + out, y + high, z],
        [x + wide + out, y - out, z + side * (deep + out)],
        [x - wide - out, y - out, z + side * (deep + out)],
      ),
      plate(
        NO,
        wall,
        [x + side * wide, y, z - deep],
        [x + side * wide, y, z + deep],
        [x + side * wide, y + high, z],
      ),
    ]),
    limb(NO, beam, [x - wide - out, y + high, z], [x + wide + out, y + high, z], [0.07, 0.07]),
  ];
};

const door = ([x, y, z]: Vec, size = 1): PartDef[] => [
  box(NO, beam, [x, y + 0.42 * size, z], [0.29 * size, 0.44 * size, 0.04]),
  box(NO, DARK, [x, y + 0.38 * size, z + 0.03], [0.21 * size, 0.38 * size, 0.04]),
];
const light = ([x, y, z]: Vec): PartDef[] => [
  box(NO, beam, [x, y, z], [0.2, 0.2, 0.03]),
  box(NO, GLOW, [x, y, z + 0.03], [0.13, 0.13, 0.03]),
];
/** A house of plaster and beams, on stone. */
const house = ([x, , z]: Vec, wide: number, high: number, deep: number): PartDef[] => [
  box(NO, stone, [x, 0.12, z], [wide + 0.06, 0.12, deep + 0.06]),
  box(NO, wall, [x, high / 2 + 0.1, z], [wide, high / 2, deep]),
  ...sides((side) => [box(NO, beam, [x + side * wide, high / 2 + 0.1, z + deep], [0.07, high / 2, 0.06])]),
  box(NO, beam, [x, high + 0.06, z + deep], [wide, 0.06, 0.05]),
];
const flag = ([x, y, z]: Vec): PartDef[] => [
  limb(NO, beam, [x, y, z], [x, y + 0.95, z], [0.04, 0.03]),
  plate(NO, "faction", [x, y + 0.95, z], [x + 0.62, y + 0.76, z + 0.05], [x, y + 0.5, z]),
];
const chimney = ([x, y, z]: Vec): PartDef[] => [
  box(NO, stone, [x, y, z], [0.16, 0.42, 0.16]),
  box(NO, beam, [x, y + 0.42, z], [0.2, 0.05, 0.2]),
];
const target = ([x, y, z]: Vec, size: number): PartDef[] => [
  ...sides((side) => [
    limb(NO, beam, [x + side * size * 0.6, 0, z - 0.1], [x, y + size, z - 0.05], [0.05, 0.05]),
  ]),
  ...(
    [
      ["#f6f1e4", 1],
      [RED, 0.72],
      ["#f6f1e4", 0.46],
      [RED, 0.22],
    ] as const
  ).map(([paint, share], index) =>
    tube(NO, paint, [x, y, z + index * 0.03], [x, y, z + 0.06 + index * 0.03], [size * share, size * share]),
  ),
];
const arrow = (from: Vec, to: Vec): PartDef[] => [
  limb(NO, "#b08a54", from, to, [0.03, 0.03]),
  ball(NO, "faction", from, [0.08, 0.08, 0.08]),
];
const barrel = ([x, y, z]: Vec, size = 1): PartDef[] => [
  tube(NO, "#a5713e", [x, y, z], [x, y + 0.3 * size, z], [0.2 * size, 0.25 * size]),
  tube(NO, "#a5713e", [x, y + 0.3 * size, z], [x, y + 0.6 * size, z], [0.25 * size, 0.2 * size]),
  tube(NO, "#5d6470", [x, y + 0.26 * size, z], [x, y + 0.34 * size, z], [0.262 * size, 0.262 * size]),
];
const crate = ([x, y, z]: Vec, size: number): PartDef[] => [
  box(NO, "#c08a4c", [x, y + size, z], [size, size, size]),
  ...sides((side) => [
    box(NO, "#8a5c30", [x, y + size + side * size * 0.85, z + size], [size, size * 0.14, 0.03]),
    box(NO, "#8a5c30", [x + side * size * 0.85, y + size, z + size], [size * 0.14, size, 0.03]),
  ]),
];

/** A long house, and the washing is out: whoever drills all day needs clean long johns. */
const barracks: BuildingLook = {
  ...{ turn: 22, at: [14, 65], top: [45, 30], smoke: [70, 21] },
  extra: [
    ...house([0, 0, -0.35], 1.3, 1.05, 0.72),
    ...roof("faction", [0, 1.15, -0.35], 1.3, 0.85, 0.72),
    ...chimney([0.85, 1.85, -0.6]),
    ...door([-0.55, 0.1, 0.4], 1.1),
    ...light([0.1, 0.72, 0.39]),
    ...light([0.8, 0.72, 0.39]),
    // Two shields over the door
    ...sides((side) => [
      ball(NO, side > 0 ? "faction" : GOLD, [-0.55 + side * 0.18, 1.2, 0.5], [0.17, 0.2, 0.06]),
    ]),
    limb(NO, beam, [0.1, 0, 1.05], [0.1, 0.95, 1.05], [0.05, 0.05]),
    limb(NO, beam, [1.6, 0, 0.95], [1.6, 0.95, 0.95], [0.05, 0.05]),
    limb(NO, "#f6f1e4", [0.1, 0.9, 1.05], [1.6, 0.9, 0.95], [0.02, 0.02]),
    // Long johns: a waist and two legs
    box(NO, "#f8f4ec", [0.5, 0.78, 1.04], [0.17, 0.1, 0.03]),
    ...sides((side) => [box(NO, "#f8f4ec", [0.5 + side * 0.1, 0.5, 1.04], [0.07, 0.22, 0.03])]),
    ball(NO, RED, [0.5, 0.8, 1.08], [0.05, 0.05, 0.02]),
    box(NO, "faction", [0.95, 0.68, 1.01], [0.15, 0.2, 0.03]),
    ...sides((side) => [box(NO, RED, [1.28 + side * 0.07, 0.72, 0.98], [0.05, 0.15, 0.03])]),
  ],
};

/** Three targets. All arrows are in the sign beside them. */
const shootingRange: BuildingLook = {
  ...{ turn: -20, at: [86, 65], top: [24, 41] },
  extra: [
    ...sides((side) => [
      limb(NO, beam, [-0.95 + side * 0.55, 0, 0.1], [-0.95 + side * 0.55, 1.3, 0.1], [0.07, 0.07]),
      limb(NO, beam, [-0.95 + side * 0.55, 0, -0.9], [-0.95 + side * 0.55, 1.3, -0.9], [0.07, 0.07]),
    ]),
    ...roof("faction", [-0.95, 1.3, -0.4], 0.62, 0.55, 0.55),
    box(NO, wall, [-0.95, 0.62, -0.9], [0.55, 0.6, 0.05]),
    box(NO, "#b98a54", [-0.95, 0.5, 0.05], [0.62, 0.07, 0.16]),
    ...barrel([-1.2, 0, 0.5], 0.75),
    ...[-0.08, 0, 0.09].flatMap((x) => arrow([-1.2 + x, 0.98, 0.5], [-1.2 + x / 2, 0.3, 0.5])),
    ...target([0.15, 0.85, -0.75], 0.42),
    ...target([1.15, 0.95, -0.55], 0.5),
    ...target([0.5, 0.6, 0.55], 0.36),
    limb(NO, beam, [1.4, 0, 0.75], [1.4, 1.05, 0.75], [0.06, 0.06]),
    box(NO, "#c99a5e", [1.4, 0.98, 0.8], [0.38, 0.2, 0.04]),
    ...arrow([1.2, 1.35, 1.3], [1.24, 1.02, 0.85]),
    ...arrow([1.45, 1.4, 1.3], [1.42, 0.96, 0.85]),
    ...arrow([1.68, 1.28, 1.3], [1.6, 1.0, 0.85]),
  ],
};

/** Round, with a dome, and a light that nobody has lit. */
const shrine: BuildingLook = {
  ...{ turn: 0, at: [62, 37], top: [50, 18] },
  extra: [
    ...[1.25, 1.08, 0.92].map((wide, step) =>
      tube(NO, step % 2 ? pale : stone, [0, step * 0.13, 0], [0, step * 0.13 + 0.14, 0], [wide, wide]),
    ),
    tube(NO, wall, [0, 0.38, 0], [0, 1.3, 0], [0.5, 0.5]),
    ...ring(7, (x, z) => [limb(NO, pale, [x * 0.8, 0.38, z * 0.8], [x * 0.8, 1.4, z * 0.8], [0.1, 0.085])]),
    tube(NO, pale, [0, 1.38, 0], [0, 1.54, 0], [0.98, 0.98]),
    ball(NO, "faction", [0, 1.54, 0], [0.86, 0.78, 0.86]),
    tube(NO, GOLD, [0, 2.26, 0], [0, 2.4, 0], [0.16, 0.1]),
    ball(NO, GOLD, [0, 2.52, 0], [0.14, 0.14, 0.14]),
    ball(NO, GLOW, [0, 0.8, 0.5], [0.2, 0.34, 0.06]),
    ...sides((side) => [
      tube(NO, stone, [side * 1.15, 0, 0.85], [side * 1.15, 0.45, 0.85], [0.12, 0.2]),
      ball(NO, "#8fe8ff", [side * 1.15, 0.62, 0.85], [0.13, 0.22, 0.13]),
    ]),
  ],
};

/** For those who think that they are better, with horns on it and a carpet before it. */
const greatHall: BuildingLook = {
  ...{ turn: 24, at: [14, 38], top: [50, 13], smoke: [72, 15] },
  extra: [
    ...house([0, 0, -0.5], 1.35, 1.35, 0.8),
    ...roof("faction", [0, 1.45, -0.5], 1.35, 1.1, 0.8),
    // The entrance with a roof of its own
    box(NO, pale, [0, 0.75, 0.55], [0.6, 0.65, 0.32]),
    plate(NO, "faction", [-0.78, 1.32, 0.95], [0, 2.1, 0.95], [0, 2.1, -0.3], [-0.78, 1.32, -0.3]),
    plate(NO, "faction", [0.78, 1.32, 0.95], [0, 2.1, 0.95], [0, 2.1, -0.3], [0.78, 1.32, -0.3]),
    plate(NO, wall, [-0.62, 1.38, 0.88], [0.62, 1.38, 0.88], [0, 2.0, 0.88]),
    ...door([0, 0.12, 0.89], 1.25),
    ...sides((side) => [
      limb(NO, GOLD, [side * 0.1, 1.66, 0.95], [side * 0.34, 1.78, 1.0], [0.05, 0.045]),
      limb(NO, GOLD, [side * 0.34, 1.78, 1.0], [side * 0.42, 2.06, 1.0], [0.045, 0.01]),
      ...light([side * 1.0, 0.85, 0.31]),
      tube(NO, "#4a4e58", [side * 0.85, 0, 1.25], [side * 0.85, 0.42, 1.25], [0.07, 0.2]),
      ball(NO, "#ff9a3c", [side * 0.85, 0.56, 1.25], [0.15, 0.22, 0.15]),
      ball(NO, GLOW, [side * 0.85, 0.52, 1.33], [0.08, 0.13, 0.08]),
    ]),
    ball(NO, pale, [0, 1.62, 0.95], [0.14, 0.18, 0.08]),
    box(NO, RED, [0, 0.03, 1.4], [0.28, 0.03, 0.5]),
    ...chimney([1.0, 2.25, -0.8]),
    ...flag([-1.2, 2.3, -0.5]),
  ],
};

/** A ring with somebody of straw in it, who has a bucket on and has never lost. */
const trainingYard: BuildingLook = {
  ...{ turn: 12, at: [20, 86], top: [27, 53] },
  extra: [
    tube(NO, "#cfae74", [0, 0, 0], [0, 0.07, 0], [1.5, 1.5]),
    ...ring(10, (x, z, at) =>
      at === 0
        ? []
        : [
            limb(NO, beam, [x * 1.5, 0, z * 1.15], [x * 1.5, 0.55, z * 1.15], [0.08, 0.07]),
            ball(NO, "faction", [x * 1.5, 0.58, z * 1.15], [0.1, 0.1, 0.1]),
          ],
    ),
    ...ring(10, (x, z, at) => {
      if (at === 0 || at === 9) return [];
      const next = ((at + 1) * 2 * Math.PI) / 10;
      return [
        limb(
          NO,
          pale,
          [x * 1.5, 0.42, z * 1.15],
          [Math.sin(next) * 1.5, 0.42, Math.cos(next) * 1.15],
          [0.04, 0.04],
        ),
      ];
    }),
    limb(NO, beam, [0.1, 0, -0.1], [0.1, 1.5, -0.1], [0.07, 0.07]),
    limb(NO, beam, [-0.5, 1.02, -0.1], [0.7, 1.1, -0.1], [0.06, 0.06]),
    ball(NO, STRAW, [0.1, 0.9, -0.05], [0.3, 0.4, 0.24]),
    ball(NO, STRAW, [0.1, 1.42, -0.05], [0.21, 0.22, 0.2]),
    tube(NO, "#98a4aa", [0.1, 1.5, -0.05], [0.16, 1.84, -0.05], [0.27, 0.2]),
    ...sides((side) => [ball(NO, DARK, [0.1 + side * 0.08, 1.42, 0.14], [0.035, 0.045, 0.02])]),
    limb(NO, DARK, [0.02, 1.32, 0.14], [0.19, 1.34, 0.14], [0.02, 0.02]),
    box(NO, "faction", [0.1, 0.72, 0.12], [0.26, 0.06, 0.1]),
    // Weights, far too heavy
    limb(NO, "#4a4e58", [-1.05, 0.2, 0.55], [-0.35, 0.2, 0.75], [0.04, 0.04]),
    ball(NO, "#4a4e58", [-1.05, 0.2, 0.55], [0.19, 0.2, 0.19]),
    ball(NO, "#4a4e58", [-0.35, 0.2, 0.75], [0.19, 0.2, 0.19]),
    box(NO, beam, [-1.05, 0.5, -0.6], [0.3, 0.5, 0.09]),
    ...sides((side) => [
      limb(NO, "#c4ccd4", [-1.05 + side * 0.14, 0.4, -0.45], [-1.05 + side * 0.18, 1.25, -0.5], [0.05, 0.02]),
    ]),
  ],
};

/** A barn that is too small: half of it stands outside, and a cheese has got away. */
const storehouse: BuildingLook = {
  ...{ turn: -22, at: [80, 86], top: [40, 27] },
  extra: [
    ...house([-0.35, 0, -0.45], 1.0, 1.15, 0.72),
    ...roof("faction", [-0.35, 1.25, -0.45], 1.0, 0.95, 0.72),
    box(NO, beam, [-0.35, 0.6, 0.3], [0.48, 0.5, 0.03]),
    ...sides((side) => [
      box(NO, "#a06c3c", [-0.35 + side * 0.23, 0.58, 0.33], [0.21, 0.46, 0.03]),
      limb(NO, pale, [-0.35 + side * 0.06, 0.18, 0.38], [-0.35 + side * 0.4, 0.98, 0.38], [0.035, 0.035]),
    ]),
    // The crane
    limb(NO, beam, [0.55, 2.0, -0.45], [1.25, 2.0, -0.1], [0.07, 0.06]),
    limb(NO, "#e6cc92", [1.2, 2.0, -0.12], [1.2, 1.5, -0.12], [0.025, 0.025]),
    ...crate([1.2, 1.02, -0.12], 0.24),
    ...crate([1.1, 0, 0.1], 0.32),
    ...crate([1.0, 0, 0.8], 0.24),
    ...barrel([0.45, 0, 0.72]),
    ...barrel([-1.35, 0, 0.55], 0.9),
    // The cheese
    tube(NO, "#ffcf4a", [-0.5, 0.26, 1.0], [-0.42, 0.26, 1.18], [0.26, 0.26]),
    ...(
      [
        [-0.52, 0.34],
        [-0.34, 0.2],
        [-0.44, 0.14],
      ] as const
    ).map(([x, y]) => ball(NO, "#d99a20", [x, y, 1.2], [0.05, 0.05, 0.02])),
  ],
};

/** A bottle on the roof says what they pour into everybody, and before the door somebody has his leg up. */
const infirmary: BuildingLook = {
  ...{ turn: -24, at: [86, 38], top: [32, 31] },
  extra: [
    ...house([0, 0, -0.5], 1.15, 1.0, 0.7),
    ...roof(pale, [0, 1.1, -0.5], 1.15, 0.8, 0.7),
    ...door([-0.55, 0.1, 0.23], 1.05),
    ...light([0.25, 0.68, 0.22]),
    ...light([0.8, 0.68, 0.22]),
    ball(NO, "#58c26a", [0.45, 2.15, -0.45], [0.36, 0.36, 0.36]),
    tube(NO, "#9ff0a8", [0.45, 2.42, -0.45], [0.45, 2.72, -0.45], [0.13, 0.11]),
    tube(NO, "#a5713e", [0.45, 2.7, -0.45], [0.45, 2.84, -0.45], [0.1, 0.12]),
    ball(NO, "#d8ffdc", [0.32, 2.28, -0.16], [0.09, 0.12, 0.05]),
    // The patient
    box(NO, beam, [0.65, 0.24, 0.95], [0.72, 0.07, 0.32]),
    ...sides((side) => [box(NO, beam, [0.65 + side * 0.68, 0.22, 0.95], [0.05, 0.3, 0.33])]),
    box(NO, "#f8f4ec", [0.65, 0.36, 0.95], [0.64, 0.07, 0.29]),
    ball(NO, "#f8f4ec", [0.14, 0.48, 0.95], [0.14, 0.08, 0.22]),
    ball(NO, "#e0b896", [0.17, 0.58, 0.95], [0.15, 0.15, 0.15]),
    tube(NO, "#f8f4ec", [0.14, 0.62, 0.95], [0.11, 0.74, 0.95], [0.16, 0.14]),
    box(NO, "faction", [0.68, 0.46, 0.95], [0.36, 0.08, 0.27]),
    limb(NO, "#f8f4ec", [0.85, 0.5, 1.0], [1.2, 0.95, 1.0], [0.11, 0.12]),
    ball(NO, "#e0b896", [1.24, 1.02, 1.0], [0.07, 0.07, 0.07]),
    limb(NO, beam, [1.33, 0.3, 0.72], [1.33, 1.45, 0.72], [0.045, 0.045]),
    limb(NO, "#e6cc92", [1.33, 1.42, 0.72], [1.12, 0.92, 1.0], [0.02, 0.02]),
  ],
};

/** A gate between two towers. Nobody has found the key yet. */
const highWall: BuildingLook = {
  ...{ turn: 8, at: [38, 37], top: [50, 41] },
  extra: [
    box(NO, stone, [0, 0.72, 0], [1.1, 0.72, 0.3]),
    ...[-0.72, -0.24, 0.24, 0.72].map((x) => box(NO, stone, [x, 1.54, 0.2], [0.14, 0.14, 0.1])),
    box(NO, beam, [0, 0.52, 0.3], [0.46, 0.54, 0.04]),
    box(NO, DARK, [0, 0.48, 0.33], [0.37, 0.48, 0.03]),
    ...[-0.24, 0, 0.24].map((x) => limb(NO, "#98a4aa", [x, 0, 0.38], [x, 0.95, 0.38], [0.035, 0.035])),
    ...[0.3, 0.65].map((y) => limb(NO, "#98a4aa", [-0.36, y, 0.38], [0.36, y, 0.38], [0.035, 0.035])),
    // A lock as large as a head
    box(NO, GOLD, [0, 0.46, 0.46], [0.13, 0.12, 0.05]),
    ball(NO, DARK, [0, 0.46, 0.52], [0.035, 0.05, 0.02]),
    ...sides((side) => [
      tube(NO, stone, [side * 1.25, 0, 0], [side * 1.25, 2.0, 0], [0.5, 0.44]),
      tube(NO, pale, [side * 1.25, 1.95, 0], [side * 1.25, 2.1, 0], [0.54, 0.54]),
      ...ring(7, (x, z) => [box(NO, stone, [side * 1.25 + x * 0.44, 2.22, z * 0.44], [0.1, 0.13, 0.1])]),
      box(NO, DARK, [side * 1.25, 1.3, 0.47], [0.06, 0.2, 0.03]),
      box(NO, "faction", [side * 1.25, 0.72, 0.5], [0.2, 0.34, 0.03]),
      ...flag([side * 1.25, 2.1, 0]),
    ]),
  ],
};

/** Peoples that are at home on other ground build with what lies there. */
const painted = (...to: readonly [Colour, Colour, Colour, Colour]): [Colour, Paint][] =>
  [wall, beam, stone, pale].map((from, index) => [from, to[index] ?? from]);

/** A well with a roof, and a bucket for everybody. */
const well: ThingDef = {
  extra: [
    tube(NO, "#9aa0a8", [0, 0, 0], [0, 0.55, 0], [0.72, 0.68]),
    tube(NO, "#c8ccd2", [0, 0.52, 0], [0, 0.64, 0], [0.76, 0.76]),
    ball(NO, "#3f9fd0", [0, 0.62, 0], [0.56, 0.05, 0.56]),
    ...sides((side) => [
      limb(NO, "#7a5230", [side * 0.66, 0.5, 0], [side * 0.66, 1.55, 0], [0.07, 0.07]),
      plate(
        NO,
        "faction",
        [-0.95, 1.95, 0],
        [0.95, 1.95, 0],
        [0.95, 1.45, side * 0.6],
        [-0.95, 1.45, side * 0.6],
      ),
    ]),
    limb(NO, "#7a5230", [-0.66, 1.3, 0], [0.66, 1.3, 0], [0.08, 0.08]),
    limb(NO, "#e6cc92", [0, 1.3, 0.02], [0, 0.95, 0.02], [0.025, 0.025]),
    tube(NO, "#a5713e", [0, 0.7, 0.02], [0, 0.96, 0.02], [0.13, 0.17]),
  ],
};
/** A drum for the whole village. */
const drum: ThingDef = {
  extra: [
    tube(NO, "#8a4b26", [0, 0.1, 0], [0, 0.95, 0], [0.62, 0.8]),
    tube(NO, "#ead9b0", [0, 0.95, 0], [0, 1.02, 0], [0.84, 0.84]),
    ...ring(9, (x, z, at) => [
      limb(NO, "#ead9b0", [x * 0.66, 0.12, z * 0.66], [x * 0.84, 0.92, z * 0.84], [0.035, 0.035]),
      ...(at % 3 === 0 ? [ball(NO, "faction", [x * 0.78, 0.55, z * 0.78], [0.14, 0.14, 0.14])] : []),
    ]),
    limb(NO, "#7a5230", [-0.45, 1.1, 0.1], [0.3, 1.16, 0.25], [0.05, 0.05]),
    ball(NO, "#f6f1e4", [0.38, 1.18, 0.27], [0.15, 0.13, 0.15]),
    ...sides((side) => [
      limb(NO, "#f0e6c8", [side * 0.75, 0.9, -0.2], [side * 1.05, 1.6, -0.3], [0.1, 0.01]),
    ]),
  ],
};
/** A crescent that hovers over its stone. */
const moon: ThingDef = {
  extra: [
    tube(NO, "#4c4468", [0, 0, 0], [0, 0.35, 0], [0.7, 0.45]),
    ...Array.from({ length: 9 }, (_, at) => {
      const angle = 0.55 + (at * (2 * Math.PI - 1.5)) / 8;
      const size = 0.05 + 0.15 * Math.sin(((at + 0.5) * Math.PI) / 9);
      return ball(
        NO,
        "#e6d8ff",
        [Math.cos(angle) * 0.52, 1.25 + Math.sin(angle) * 0.52, 0],
        [size + 0.07, size + 0.07, 0.1],
      );
    }),
    ball(NO, "faction", [0.1, 1.25, 0], [0.13, 0.13, 0.13]),
    ...ring(5, (x, z) => [
      limb(NO, "faction", [x * 0.6, 0, z * 0.6], [x * 0.72, 0.5, z * 0.72], [0.1, 0.01]),
    ]),
  ],
};
/** A desk with a contract as long as the way to it. */
const desk: ThingDef = {
  extra: [
    box(NO, "#5a2622", [0, 0.72, -0.1], [0.95, 0.07, 0.42]),
    ...sides((side) => [box(NO, "#3a1a1c", [side * 0.72, 0.34, -0.1], [0.16, 0.34, 0.34])]),
    box(NO, "#f6ead0", [0.05, 0.81, -0.05], [0.3, 0.02, 0.34]),
    plate(NO, "#f6ead0", [-0.25, 0.82, 0.3], [0.35, 0.82, 0.3], [0.35, 0.03, 0.55], [-0.25, 0.03, 0.55]),
    box(NO, "#f6ead0", [0.05, 0.03, 1.0], [0.3, 0.02, 0.48]),
    ...[0.62, 0.8, 0.98, 1.16].map((z) => box(NO, DARK, [0.02, 0.055, z], [0.2, 0.01, 0.025])),
    ball(NO, RED, [0.2, 0.07, 1.34], [0.09, 0.03, 0.09]),
    tube(NO, DARK, [-0.6, 0.78, -0.1], [-0.6, 0.94, -0.1], [0.1, 0.07]),
    limb(NO, "faction", [-0.6, 0.9, -0.1], [-0.35, 1.5, -0.2], [0.02, 0.09]),
    tube(NO, pale, [0.66, 0.78, -0.2], [0.66, 1.05, -0.2], [0.07, 0.06]),
    ball(NO, "#ff9a3c", [0.66, 1.16, -0.2], [0.07, 0.13, 0.07]),
  ],
};
/** A mug. It is full. */
const mug: ThingDef = {
  extra: [
    tube(NO, "#a5713e", [0, 0, 0], [0, 1.25, 0], [0.68, 0.6]),
    ...[0.16, 0.98].map((y) => tube(NO, GOLD, [0, y, 0], [0, y + 0.13, 0], [0.71, 0.69])),
    ...ring(7, (x, z, at) => [
      ball(NO, "#fff6e0", [x * 0.4, 1.28 + (at % 2) * 0.08, z * 0.4], [0.28, 0.2, 0.28]),
    ]),
    ball(NO, "#fff6e0", [0, 1.42, 0], [0.4, 0.22, 0.4]),
    limb(NO, "#fff6e0", [0.32, 1.25, 0.5], [0.36, 0.72, 0.62], [0.13, 0.06]),
    limb(NO, "#7a5230", [0.62, 1.0, 0], [1.05, 0.9, 0], [0.09, 0.09]),
    limb(NO, "#7a5230", [1.05, 0.9, 0], [1.05, 0.42, 0], [0.09, 0.09]),
    limb(NO, "#7a5230", [1.05, 0.42, 0], [0.66, 0.3, 0], [0.09, 0.09]),
    ball(NO, "faction", [0, 0.64, 0.64], [0.2, 0.2, 0.05]),
  ],
};
/** A grave that somebody has just left. */
const grave: ThingDef = {
  extra: [
    box(NO, "#8a8e88", [0, 0.6, -0.5], [0.42, 0.55, 0.12]),
    tube(NO, "#8a8e88", [0, 1.14, -0.62], [0, 1.14, -0.38], [0.42, 0.42]),
    ball(NO, "faction", [0, 1.1, -0.36], [0.15, 0.17, 0.04]),
    ball(NO, "#6b4f34", [0, 0.04, 0.35], [0.66, 0.16, 0.85]),
    ball(NO, "#1c1418", [0, 0.13, 0.35], [0.4, 0.09, 0.6]),
    ball(NO, "#6b4f34", [0.85, 0.08, 0.35], [0.34, 0.26, 0.5]),
    limb(NO, "#7a5230", [0.85, 0.2, 0.3], [0.7, 1.25, 0.15], [0.045, 0.045]),
    // One hand still looks for the other shoe
    limb(NO, "#f0ead6", [-0.1, 0.1, 0.5], [-0.14, 0.56, 0.55], [0.06, 0.05]),
    ...[-0.12, -0.04, 0.05, 0.12].map((x) =>
      limb(NO, "#f0ead6", [-0.14, 0.56, 0.55], [-0.14 + x, 0.8 - Math.abs(x), 0.58], [0.035, 0.03]),
    ),
  ],
};

const way = (...spots: [number, number][]) => spots;

export const town: TownLook = {
  buildings: {
    barracks,
    "shooting-range": shootingRange,
    shrine,
    "great-hall": greatHall,
    "training-yard": trainingYard,
    storehouse,
    infirmary,
    "high-wall": highWall,
  },
  peoples: {
    humans: { paint: [], monument: well },
    orcs: { paint: painted("#c79a62", "#5a3a22", "#8a7a5e", "#ead9b0"), monument: drum },
    darkelves: { paint: painted("#7c6a9c", "#33284a", "#564c78", "#cfc0ee"), monument: moon },
    demons: { paint: painted("#9a463a", "#33191c", "#563840", "#e8b088"), monument: desk },
    dwarves: { paint: painted("#b0aa9c", "#6a4a2c", "#747a86", "#d8d2c2"), monument: mug },
    necromancers: { paint: painted("#bdb9a4", "#4a4640", "#666c64", "#ece6d2"), monument: grave },
  },
  scaffold: {
    extra: [
      ...sides((side) => [
        limb(NO, "#c99a5e", [side * 1.45, 0, 0.9], [side * 1.45, 2.1, 0.9], [0.06, 0.06]),
        limb(NO, "#c99a5e", [side * 0.5, 0, 1.0], [side * 0.5, 2.1, 1.0], [0.06, 0.06]),
      ]),
      ...[0.75, 1.5].map((y) => box(NO, "#e0b87c", [0, y, 0.95], [1.6, 0.05, 0.16])),
      limb(NO, "#c99a5e", [-1.45, 0.1, 1.0], [-0.5, 1.45, 1.05], [0.04, 0.04]),
      limb(NO, "#c99a5e", [1.45, 0.1, 1.0], [0.5, 1.45, 1.05], [0.04, 0.04]),
      // Half an hour's break since this morning
      ...barrel([1.0, 0.8, 0.95], 0.6),
      limb(NO, "#8a5c30", [-0.1, 0.85, 1.0], [0.25, 1.1, 1.0], [0.035, 0.035]),
      box(NO, "#7d858f", [0.28, 1.12, 1.0], [0.12, 0.07, 0.07]),
    ],
  },
  pet: { thing: goat(false), voice: "scapegoat", says: 6 },
  says: 2,
  camp: { recruit: "barracks", gear: "storehouse", terrain: "grass" },
  ground: [9, 7],
  roads: {
    like: "mud",
    ways: [
      way([0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4]),
      way([4, 4], [4, 5], [4, 6]),
      way([4, 4], [4, 3], [4, 2]),
    ],
  },
};
