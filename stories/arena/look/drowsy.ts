// The boomerang rack and the camp bed. Made of simple solids, looking to the front.
import type { PartDef, Vec } from "../../../src/story/figure.ts";
import type { ThingDef } from "../../../src/story/model.ts";
import type { Colour } from "../../../src/story/types.ts";
import { ball, box, limb, tube } from "./forms.ts";

const NO = "";
const [WOOD, DARK, RED, WHITE]: Colour[] = ["#c88a48", "#7a4a28", "#d8482c", "#fff4dc"];

/** Two arms with painted tips, lying in the plane that `up` says: upright on the rack, flat in the air. */
export function boomerang([x, y, z]: Vec, size: number, upright: boolean): PartDef[] {
  const at = (right: number, up: number): Vec =>
    upright ? [x + right * size, y + up * size, z] : [x + right * size, y, z + up * size];
  return ([1, -1] as const).flatMap((side) => [
    limb(NO, WOOD as Colour, at(0, 0.5), at(side * 0.42, 0), [0.3 * size, 0.26 * size]),
    limb(NO, WHITE as Colour, at(side * 0.42, 0), at(side * 0.56, -0.17), [0.27 * size, 0.26 * size]),
    limb(NO, RED as Colour, at(side * 0.56, -0.17), at(side * 0.74, -0.38), [0.27 * size, 0.2 * size]),
  ]);
}

/** Two forked posts with a bar, and on it the one that always comes back. */
const rackOf = (...held: readonly PartDef[]): ThingDef => ({
  turn: 0,
  extra: [
    ...([1, -1] as const).flatMap((side) => [
      tube(NO, DARK as Colour, [side * 0.62, 0, 0], [side * 0.62, 1.06, 0], [0.1, 0.08]),
      limb(NO, DARK as Colour, [side * 0.62, 1.04, 0], [side * 0.78, 1.3, 0], [0.12, 0.07]),
      limb(NO, DARK as Colour, [side * 0.62, 1.04, 0], [side * 0.46, 1.3, 0], [0.12, 0.07]),
      limb(NO, DARK as Colour, [side * 0.62, 0.1, -0.34], [side * 0.62, 0.1, 0.34], [0.14, 0.14]),
      // Ribbons, so that one sees from afar what this is
      limb(NO, RED as Colour, [side * 0.62, 0.84, 0.09], [side * 0.7, 0.46, 0.18], [0.12, 0.05]),
    ]),
    limb(NO, "#a06a3c", [-0.78, 1.06, 0], [0.78, 1.06, 0], [0.11, 0.11]),
    ...held,
  ],
});
export const rack = rackOf(...boomerang([0, 1.2, 0.12], 1.15, true));
/** As long as it is on its way. */
export const emptyRack = rackOf();
export const flyingBoomerang: ThingDef = { extra: boomerang([0, 0, 0], 1, false) };

/** `slept`: how many have been in it. The second one was too heavy. */
export function bed(slept: 0 | 1 | 2): ThingDef {
  const sags = slept === 2 ? 0.2 : 0;
  const legs = ([1, -1] as const).flatMap((side) => [
    tube(NO, DARK as Colour, [side * 0.44, 0, -0.84], [side * 0.44, 0.94, -0.84], [0.08, 0.08]),
    ball(NO, "#f4c84a", [side * 0.44, 1, -0.84], [0.1, 0.1, 0.1]),
    tube(NO, DARK as Colour, [side * 0.44, 0, 0.84], [side * 0.44, 0.62 - sags, 0.84], [0.08, 0.08]),
    ball(NO, "#f4c84a", [side * 0.44, 0.68 - sags, 0.84], [0.1, 0.1, 0.1]),
  ]);
  const springs = ([-0.3, 0.06, 0.34] as const).flatMap((x, at) =>
    Array.from({ length: 4 }, (_, turn) =>
      limb(
        NO,
        "#c4ccd8",
        [x + (turn % 2 ? 0.07 : -0.07), 0.5 + turn * 0.11, at * 0.3 - 0.2],
        [x + (turn % 2 ? -0.07 : 0.07), 0.61 + turn * 0.11, at * 0.3 - 0.2],
        [0.05, 0.05],
      ),
    ),
  );
  return {
    turn: 28,
    extra: [
      ...legs,
      box(NO, "#a06a3c", [0, 0.72, -0.86], [0.84, 0.36, 0.08]),
      box(NO, WHITE as Colour, [0, 0.42 - sags / 2, 0], [0.84, 0.18, 1.64]),
      // The blanket: made, thrown back, or on the floor
      ...(slept === 0
        ? [
            box(NO, "#4a78c8", [0, 0.5, 0.26], [0.92, 0.14, 1.12]),
            box(NO, WHITE as Colour, [0, 0.53, -0.3], [0.94, 0.14, 0.18]),
          ]
        : slept === 1
          ? [
              box(NO, "#4a78c8", [0.06, 0.5, 0.52], [0.94, 0.14, 0.6]),
              ball(NO, "#4a78c8", [0.1, 0.58, 0.2], [0.44, 0.13, 0.2]),
              ball(NO, "#3c64ac", [-0.26, 0.56, 0.34], [0.24, 0.12, 0.18]),
            ]
          : [
              ball(NO, "#4a78c8", [0.6, 0.1, 0.5], [0.34, 0.11, 0.42]),
              ball(NO, "#3c64ac", [0.66, 0.16, 0.24], [0.2, 0.11, 0.2]),
              ...springs,
            ]),
      ball(NO, "#ffffff", [slept ? 0.12 : 0, 0.6 - sags, -0.56], [0.34, 0.13, 0.2]),
    ],
  };
}
