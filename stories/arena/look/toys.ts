// The box with the boxing glove and the scapegoat. Made of simple solids, looking to the front.
import type { PartDef, Vec } from "../../../src/story/figure.ts";
import type { ThingDef } from "../../../src/story/model.ts";
import type { Colour } from "../../../src/story/types.ts";
import { ball, box, limb, sides } from "./forms.ts";

const NO = "";
const RED = "#d83a3a";

/** Gold dots on the front say how often it still goes off. Empty, the glove hangs out on its spring. */
export function jack(charges: 0 | 1 | 2): ThingDef {
  const [wall, edge, gold] = ["#3c78c8", "#f4d06a", "#ffe08a"] as const;
  const shut: PartDef[] = [
    box(NO, RED, [0, 0.94, 0], [0.56, 0.07, 0.56]),
    ball(NO, gold, [0, 1.06, 0], [0.12, 0.1, 0.12]),
  ];
  // One turn after the other, up and over the edge
  const coil = (step: number): Vec => {
    const angle = step * 1.9;
    const over = Math.max(0, step - 7) * 0.09;
    return [
      Math.cos(angle) * 0.15 + over,
      0.75 + Math.min(step, 7) * 0.11 - over * over * 0.9,
      Math.sin(angle) * 0.15 + over * 0.5,
    ];
  };
  const out: PartDef[] = [
    // The lid leans behind it
    box(NO, RED, [-0.62, 1.1, 0], [0.07, 0.42, 0.54]),
    box(NO, "#24304c", [0, 0.86, 0], [0.46, 0.03, 0.46]),
    ...Array.from({ length: 13 }, (_, step) =>
      limb(NO, "#c4ccd4", coil(step), coil(step + 1), [0.045, 0.045]),
    ),
    ...glove([0.82, 1.12, 0.42], 0.27),
  ];
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      box(NO, wall, [0, 0.44, 0], [0.5, 0.42, 0.5]),
      ...[0.06, 0.82].map((up) => box(NO, edge, [0, up, 0], [0.54, 0.05, 0.54])),
      ...sides((side) => [
        box(NO, edge, [side * 0.5, 0.44, 0.5], [0.05, 0.42, 0.05]),
        box(NO, edge, [side * 0.5, 0.44, -0.5], [0.05, 0.42, 0.05]),
      ]),
      ...Array.from({ length: charges }, (_, index) =>
        ball(NO, gold, [(index - (charges - 1) / 2) * 0.4, 0.46, 0.5], [0.13, 0.13, 0.05]),
      ),
      // The crank
      limb(NO, "#c4ccd4", [0.5, 0.5, 0], [0.74, 0.5, 0], [0.05, 0.05]),
      limb(NO, "#c4ccd4", [0.74, 0.5, 0], [0.74, 0.74, 0], [0.05, 0.05]),
      ball(NO, RED, [0.8, 0.76, 0], [0.09, 0.09, 0.09]),
      ...(charges > 0 ? shut : out),
    ],
  };
}

export function glove([x, y, z]: Vec, size: number): PartDef[] {
  return [
    ball(NO, RED, [x, y, z], [size, size * 0.95, size * 1.1]),
    ball(NO, RED, [x - size * 0.75, y + size * 0.3, z + size * 0.5], [size * 0.42, size * 0.42, size * 0.55]),
    limb(
      NO,
      "#f8f0e0",
      [x, y + size * 0.6, z - size * 0.2],
      [x, y + size * 1.1, z - size * 0.3],
      [0.17, 0.19],
    ),
  ];
}

/** Patient it chews and has a target on its side. Cross it lowers its horns. */
export function goat(cross: boolean): ThingDef {
  const [fur, pale, horn, dark]: Colour[] = ["#f2ebdc", "#d8ccb4", "#8c7458", "#2a2430"] as const;
  const [up, out] = cross ? [0.98, 0.86] : [1.42, 0.7];
  const nose: Vec = cross ? [0, up - 0.24, out + 0.24] : [0, up - 0.14, out + 0.36];
  return {
    ...{ turn: 25 },
    extra: [
      limb(NO, fur as Colour, [0, 0.82, -0.42], [0, 0.86, 0.36], [0.33, 0.31]),
      ball(NO, fur as Colour, [0, 0.82, -0.44], [0.33, 0.34, 0.3]),
      ball(NO, fur as Colour, [0, 0.84, 0.38], [0.31, 0.34, 0.3]),
      // The white, the red and the middle: everybody knows where to aim
      ...sides((side) =>
        (
          [
            [RED, 0.27],
            ["#ffffff", 0.19],
            [RED, 0.1],
          ] as const
        ).map(([paint, size], ring) =>
          ball(NO, paint, [side * (0.29 + ring * 0.025), 0.86, -0.06], [0.05, size, size]),
        ),
      ),
      ...sides((side) =>
        [-0.42, 0.36].flatMap((z) => [
          limb(NO, pale as Colour, [side * 0.18, 0.66, z], [side * 0.19, 0.1, z], [0.11, 0.07]),
          box(NO, dark as Colour, [side * 0.19, 0.06, z + 0.02], [0.08, 0.06, 0.1]),
        ]),
      ),
      limb(NO, fur as Colour, [0, 0.98, -0.7], [0, cross ? 1.34 : 1.12, -0.88], [0.08, 0.03]),
      limb(NO, fur as Colour, [0, 0.94, 0.46], [0, up, out], [0.2, 0.15]),
      ball(NO, fur as Colour, [0, up, out], [0.2, 0.2, 0.22]),
      limb(NO, fur as Colour, [0, up, out], nose, [0.17, 0.11]),
      ball(NO, "#e8a8a0", [nose[0], nose[1], nose[2] + 0.06], [0.09, 0.06, 0.05]),
      limb(
        NO,
        pale as Colour,
        [0, nose[1] - 0.08, nose[2] - 0.08],
        [0, nose[1] - 0.38, nose[2] - 0.04],
        [0.08, 0.01],
      ),
      ...sides((side) => [
        ball(NO, "#ffffff", [side * 0.15, up + 0.06, out + 0.13], [0.07, 0.08, 0.06]),
        ball(NO, cross ? RED : (dark as Colour), [side * 0.17, up + 0.05, out + 0.18], [0.04, 0.05, 0.03]),
        limb(
          NO,
          pale as Colour,
          [side * 0.16, up + 0.04, out - 0.06],
          [side * 0.42, up - 0.04, out - 0.1],
          [0.07, 0.03],
        ),
        limb(
          NO,
          horn as Colour,
          [side * 0.09, up + 0.16, out - 0.02],
          [side * 0.15, up + 0.46, out - 0.2],
          [0.07, 0.05],
        ),
        limb(
          NO,
          horn as Colour,
          [side * 0.15, up + 0.46, out - 0.2],
          [side * 0.24, up + 0.48, out - 0.48],
          [0.05, 0.015],
        ),
        ...(cross
          ? [
              limb(
                NO,
                dark as Colour,
                [side * 0.05, up + 0.1, out + 0.2],
                [side * 0.22, up + 0.2, out + 0.16],
                [0.03, 0.03],
              ),
            ]
          : []),
      ]),
      // Something it has found
      ...(cross
        ? []
        : [
            limb(
              NO,
              "#5cae3c",
              [0.04, nose[1] - 0.03, nose[2] + 0.04],
              [0.26, nose[1] + 0.02, nose[2] + 0.1],
              [0.025, 0.05],
            ),
          ]),
    ],
  };
}
