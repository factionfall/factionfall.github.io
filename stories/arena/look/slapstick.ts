// The cake stand and the wash tub. Made of simple solids, looking to the front.
import type { PartDef } from "../../../src/story/figure.ts";
import type { ThingDef } from "../../../src/story/model.ts";
import type { Colour } from "../../../src/story/types.ts";
import { ball, limb, ring, tube } from "./forms.ts";

const NO = "";
const [CREAM, PINK, CHERRY, SPONGE]: Colour[] = ["#fff4e4", "#f49ab8", "#d8283c", "#d89a58"] as const;

/** Without its plate, and the cream goes ahead. */
export const flyingCake: ThingDef = { extra: cake(0, -0.2, 0, 0.5).slice(1) };

/** One whole cake on its plate, with cream all around and a cherry on top. */
function cake(x: number, y: number, z: number, size: number): PartDef[] {
  const on = (up: number, width: number, to: number, paint: Colour): PartDef =>
    tube(NO, paint, [x, y + up * size, z], [x, y + to * size, z], [width * size, width * size]);
  return [
    on(0, 1.15, 0.08, "#ffffff"),
    on(0.08, 0.9, 0.42, SPONGE as Colour),
    on(0.42, 0.94, 0.7, CREAM as Colour),
    ...ring(6, (right, ahead) => [
      ball(
        NO,
        PINK as Colour,
        [x + right * 0.72 * size, y + 0.74 * size, z + ahead * 0.72 * size],
        [0.2 * size, 0.2 * size, 0.2 * size],
      ),
    ]),
    ball(NO, CHERRY as Colour, [x, y + 0.84 * size, z], [0.25 * size, 0.25 * size, 0.25 * size]),
  ];
}

/** As many cakes as can still be thrown. Empty, only crumbs are left. */
export function cakes(left: 0 | 1 | 2 | 3): ThingDef {
  const places = [
    [-0.34, 0.86, 0.2, 0.34],
    [0.36, 0.86, 0.16, 0.34],
    [0, 1.3, -0.16, 0.42],
  ] as const;
  return {
    turn: 0,
    extra: [
      // A round table with a cloth that hangs down in stripes
      tube(NO, "#8a5a38", [0, 0, 0], [0, 0.8, 0], [0.34, 0.3]),
      tube(NO, "#ffffff", [0, 0.8, 0], [0, 0.86, 0], [0.84, 0.84]),
      ...ring(14, (right, ahead, at) => [
        limb(
          NO,
          at % 2 === 0 ? (PINK as Colour) : "#ffffff",
          [right * 0.79, 0.8, ahead * 0.79],
          [right * 0.86, 0.5, ahead * 0.86],
          [0.17, 0.15],
        ),
      ]),
      // The best one stands higher than the others
      tube(NO, "#f4d06a", [0, 0.86, -0.16], [0, 1.24, -0.16], [0.07, 0.07]),
      tube(NO, "#f4d06a", [0, 1.24, -0.16], [0, 1.3, -0.16], [0.44, 0.48]),
      ...places.slice(3 - left).flatMap(([x, y, z, size]) => cake(x, y, z, size)),
      ...(left === 0
        ? ring(5, (right, ahead) => [
            ball(NO, SPONGE as Colour, [right * 0.4, 0.9, ahead * 0.4], [0.07, 0.05, 0.07]),
          ])
        : []),
    ],
  };
}

/** Full of foam, and somebody has forgotten their duck. */
export const tub: ThingDef = {
  turn: 20,
  extra: [
    tube(NO, "#a8703c", [0, 0, 0], [0, 0.78, 0], [0.66, 0.86]),
    tube(NO, "#8c98a8", [0, 0.16, 0], [0, 0.25, 0], [0.72, 0.74]),
    tube(NO, "#8c98a8", [0, 0.56, 0], [0, 0.65, 0], [0.84, 0.86]),
    tube(NO, "#6cc4e8", [0, 0.78, 0], [0, 0.8, 0], [0.78, 0.78]),
    ...ring(9, (right, ahead, at) => [
      ball(
        NO,
        at % 3 === 0 ? "#dcf0ff" : "#ffffff",
        [right * 0.58, 0.84 + (at % 2) * 0.08, ahead * 0.58],
        [0.24, 0.2 + (at % 3) * 0.04, 0.24],
      ),
    ]),
    ...ring(4, (right, ahead) => [
      ball(NO, "#ffffff", [right * 0.26 - 0.14, 0.94, ahead * 0.26 - 0.12], [0.2, 0.2, 0.2]),
    ]),
    // The duck
    ball(NO, "#ffd23c", [0.2, 1.02, 0.2], [0.2, 0.15, 0.25]),
    ball(NO, "#ffd23c", [0.2, 1.24, 0.34], [0.14, 0.14, 0.14]),
    ball(NO, "#f08a28", [0.2, 1.22, 0.49], [0.08, 0.035, 0.08]),
    ball(NO, "#2a2430", [0.1, 1.28, 0.44], [0.03, 0.03, 0.03]),
    ball(NO, "#2a2430", [0.3, 1.28, 0.44], [0.03, 0.03, 0.03]),
  ],
};
