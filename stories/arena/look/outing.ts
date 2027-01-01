// The fishing rod and the chilli pot. Made of simple solids, looking to the front.
import type { PartDef, Vec } from "../../../src/story/figure.ts";
import type { ThingDef } from "../../../src/story/model.ts";
import type { Colour } from "../../../src/story/types.ts";
import { ball, box, limb, ring, tube } from "./forms.ts";

const NO = "";
const [WOOD, CANE, STEEL, RED]: Colour[] = ["#7a4a28", "#d8a858", "#c4ccd8", "#d8282c"];

/** Red and white, and below it what hurts. */
function float([x, y, z]: Vec, size: number): PartDef[] {
  const on = (right: number, up: number, ahead: number): Vec => [
    x + right * size,
    y + up * size,
    z + ahead * size,
  ];
  return [
    ball(NO, RED as Colour, on(0, 0.12, 0), [0.26 * size, 0.24 * size, 0.26 * size]),
    ball(NO, "#ffffff", on(0, -0.08, 0), [0.24 * size, 0.22 * size, 0.24 * size]),
    limb(NO, STEEL as Colour, on(0, -0.2, 0), on(0, -0.62, 0), [0.07 * size, 0.07 * size]),
    limb(NO, STEEL as Colour, on(0, -0.62, 0), on(0, -0.74, 0.18), [0.08 * size, 0.08 * size]),
    limb(NO, STEEL as Colour, on(0, -0.74, 0.18), on(0, -0.5, 0.32), [0.08 * size, 0.03 * size]),
  ];
}

export const hook: ThingDef = { extra: float([0, 0, 0], 1.1) };

/** `hooked`: false as long as its hook is out there. `casts`: how often it has been used. The second time was too heavy for it. */
export function rod(casts: 0 | 1 | 2, hooked = true): ThingDef {
  const whole: readonly (readonly [Vec, Vec])[] = [
    [
      [0, 0.5, -0.5],
      [0, 1.35, 0.1],
    ],
    [
      [0, 1.35, 0.1],
      [0, 1.9, 0.8],
    ],
    // Somebody was heavy
    [[0, 1.9, 0.8], casts === 0 ? [0, 2.1, 1.5] : [0, 1.8, 1.5]],
  ];
  const snapped: readonly (readonly [Vec, Vec])[] = [
    [
      [0, 0.5, -0.5],
      [0, 1.35, 0.1],
    ],
    [
      [0, 1.32, 0.08],
      [0.16, 0.62, 0.5],
    ],
  ];
  const tip: Vec = casts === 0 ? [0, 2.1, 1.5] : [0, 1.8, 1.5];
  return {
    turn: 68,
    extra: [
      // Two forked sticks hold it, and there is a box for whoever waits
      limb(NO, WOOD as Colour, [0, 0, -0.34], [0, 0.66, -0.34], [0.13, 0.11]),
      limb(NO, WOOD as Colour, [0, 0, 0.1], [0, 1.28, 0.1], [0.13, 0.11]),
      box(NO, "#3c7c8c", [-0.46, 0.14, -0.42], [0.34, 0.28, 0.46]),
      box(NO, "#f4d06a", [-0.46, 0.3, -0.42], [0.38, 0.05, 0.5]),
      ...(casts === 2 ? snapped : whole).map(([from, to], at) =>
        limb(NO, CANE as Colour, from, to, [0.2 - at * 0.035, 0.165 - at * 0.035]),
      ),
      tube(NO, "#3a3440", [0.02, 0.78, -0.3], [0.24, 0.78, -0.3], [0.17, 0.17]),
      limb(NO, STEEL as Colour, [0.26, 0.78, -0.3], [0.3, 0.98, -0.3], [0.05, 0.05]),
      ...(casts < 2 && !hooked
        ? []
        : casts === 2
          ? [limb(NO, "#ffffff", [0.16, 0.62, 0.5], [0.34, 0.03, 0.7], [0.03, 0.03])]
          : [limb(NO, "#ffffff", tip, [0, 1.1, tip[2]], [0.045, 0.045]), ...float([0, 0.94, tip[2]], 0.8)]),
    ],
  };
}

/** A pod with its stalk. */
const pod = (at: Vec, to: Vec, size: number): PartDef[] => [
  limb(NO, RED as Colour, at, to, [0.15 * size, 0.04 * size]),
  ball(NO, "#4c9c3c", at, [0.09 * size, 0.07 * size, 0.09 * size]),
];

/** `helpings`: what is left in it. */
export function chilli(helpings: 0 | 1 | 2): ThingDef {
  const level = 1.02;
  return {
    turn: 0,
    extra: [
      // Logs and embers
      ...ring(5, (right, ahead) => [
        limb(
          NO,
          WOOD as Colour,
          [right * 0.6, 0.08, ahead * 0.6],
          [right * 0.1, 0.2, ahead * 0.1],
          [0.15, 0.13],
        ),
      ]),
      ...(helpings > 0
        ? ring(6, (right, ahead) => [
            ball(NO, "#ff9a3c", [right * 0.3, 0.12, ahead * 0.3], [0.11, 0.16, 0.11]),
          ])
        : []),
      // A fat pot of copper with two handles
      tube(NO, "#a8582c", [0, 0.3, 0], [0, 0.5, 0], [0.42, 0.64]),
      tube(NO, "#c06c38", [0, 0.5, 0], [0, 1, 0], [0.64, 0.66]),
      tube(NO, "#e09858", [0, 1, 0], [0, 1.1, 0], [0.74, 0.74]),
      ...([1, -1] as const).map((side) =>
        limb(NO, "#e09858", [side * 0.68, 0.84, -0.14], [side * 0.84, 0.84, 0.14], [0.1, 0.1]),
      ),
      // Dark inside, and the less there is, the more one sees of it
      tube(NO, "#3c2018", [0, 1.02, 0], [0, 1.11, 0], [0.64, 0.64]),
      ...(helpings > 0
        ? [
            tube(
              NO,
              "#e0401c",
              [0, 1.04, 0],
              [0, 1.12 + helpings * 0.02, 0],
              [0.24 + helpings * 0.18, 0.24 + helpings * 0.18],
            ),
          ]
        : []),
      ...(helpings > 0
        ? ring(helpings * 2 + 1, (right, ahead) => [
            ball(NO, "#f4702c", [right * 0.34, level + 0.1, ahead * 0.34], [0.12, 0.07, 0.12]),
          ])
        : []),
      ...(helpings > 0 ? pod([0.1, level + 0.14, 0.12], [-0.2, level + 0.2, 0.34], 1.2) : []),
      ...(helpings > 1 ? pod([-0.16, level + 0.14, -0.1], [0.22, level + 0.22, -0.26], 1.2) : []),
      // The spoon
      limb(NO, CANE as Colour, [0.2, level, -0.1], [0.56, 1.66, -0.36], [0.07, 0.07]),
      ball(NO, CANE as Colour, [0.58, 1.72, -0.38], [0.11, 0.11, 0.09]),
      // And a wreath of pods on the front, as a warning
      ...[-0.34, 0, 0.34].flatMap((x) => pod([x, 0.86, 0.66], [x + 0.05, 0.56, 0.72], 1)),
    ],
  };
}
