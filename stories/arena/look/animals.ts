// Animals and other things that are only there before a battle (preludes.ts). Made of simple solids, looking to the front.
import type { PartDef, Vec } from "../../../src/story/figure.ts";
import type { ThingDef } from "../../../src/story/model.ts";
import type { Colour } from "../../../src/story/types.ts";
import { ball, box, limb, plate, ring, sides, tube } from "./forms.ts";

const NO = "";
const EYE = "#1d1a24";

/** Four of them, from the belly down to the hooves. */
const legs = (
  paint: Colour,
  hoof: Colour,
  wide: number,
  long: number,
  top: number,
  thick: number,
): PartDef[] =>
  sides((side) =>
    [-long, long].flatMap((z) => [
      limb(NO, paint, [side * wide, top, z], [side * wide, 0.12, z], [thick, thick * 0.6]),
      box(NO, hoof, [side * wide, 0.06, z + 0.02], [thick * 0.75, 0.06, thick * 0.9]),
    ]),
  );

const FUR = "#b5713a";
const PALE = "#ecd9bb";
/** `head`: where the neck ends. `down`: how far the nose points to the ground. */
const deer = (head: Vec, down: number, antlers: boolean): ThingDef => {
  const [, up, out] = head;
  const nose: Vec = [0, up - 0.12 - 0.2 * down, out + 0.42 - 0.22 * down];
  const parts = [
    limb(NO, FUR, [0, 1.12, -0.5], [0, 1.16, 0.42], [0.31, 0.29]),
    ball(NO, FUR, [0, 1.12, -0.5], [0.31, 0.32, 0.3]),
    ball(NO, FUR, [0, 1.14, 0.42], [0.29, 0.32, 0.3]),
    ball(NO, PALE, [0, 0.94, 0], [0.22, 0.16, 0.5]),
    ball(NO, "#ffffff", [0, 1.26, -0.8], [0.1, 0.16, 0.09]),
    ...[-0.35, 0, 0.3].flatMap((z) =>
      sides((side) => [ball(NO, PALE, [side * 0.24, 1.28, z], [0.06, 0.05, 0.06])]),
    ),
    ...legs(FUR, "#3a2a22", 0.17, 0.4, 1, 0.1),
    limb(NO, FUR, [0, 1.22, 0.5], head, [0.2, 0.13]),
    ball(NO, FUR, head, [0.17, 0.17, 0.2]),
    limb(NO, FUR, head, nose, [0.14, 0.08]),
    ball(NO, EYE, nose, [0.07, 0.06, 0.06]),
    ...sides((side) => [
      ball(NO, EYE, [side * 0.15, up + 0.03, out + 0.1], [0.035, 0.05, 0.04]),
      limb(NO, FUR, [side * 0.1, up + 0.1, out - 0.06], [side * 0.36, up + 0.27, out - 0.12], [0.07, 0.02]),
    ]),
  ];
  const horns = sides((side) => {
    const at = (x: number, y: number, z: number): Vec => [side * x, up + y, out - z];
    return [
      limb(NO, "#e8dcc0", at(0.07, 0.12, 0.05), at(0.34, 0.55, 0.2), [0.045, 0.035]),
      limb(NO, "#e8dcc0", at(0.34, 0.55, 0.2), at(0.3, 0.95, 0.1), [0.035, 0.015]),
      limb(NO, "#e8dcc0", at(0.22, 0.36, 0.13), at(0.24, 0.6, -0.1), [0.03, 0.012]),
      limb(NO, "#e8dcc0", at(0.34, 0.55, 0.2), at(0.58, 0.78, 0.22), [0.03, 0.012]),
    ];
  });
  return { extra: [...parts, ...(antlers ? horns : [])] };
};
export const buck = deer([0, 1.85, 0.8], 0, true);
export const buckGrazing = deer([0, 0.55, 0.98], 1, true);
export const doe = deer([0, 1.8, 0.78], 0, false);
export const doeGrazing = deer([0, 0.5, 0.98], 1, false);

const WOOL = "#f3efe4";
export const sheep: ThingDef = {
  extra: [
    ball(NO, WOOL, [0, 0.78, 0], [0.44, 0.4, 0.62]),
    ...ring(7, (x, z) => [ball(NO, WOOL, [x * 0.32, 0.86, z * 0.46], [0.22, 0.24, 0.24])]),
    ...[-0.3, 0, 0.3].map((z) => ball(NO, WOOL, [0, 1.1, z], [0.26, 0.17, 0.24])),
    ball(NO, WOOL, [0, 0.9, -0.66], [0.12, 0.12, 0.12]),
    ...legs("#3b3440", "#231f29", 0.22, 0.32, 0.5, 0.09),
    ball(NO, "#3b3440", [0, 1.02, 0.72], [0.19, 0.22, 0.26]),
    ball(NO, WOOL, [0, 1.22, 0.62], [0.18, 0.12, 0.16]),
    ...sides((side) => [
      ball(NO, "#ffffff", [side * 0.12, 1.08, 0.91], [0.06, 0.07, 0.04]),
      ball(NO, EYE, [side * 0.12, 1.08, 0.945], [0.03, 0.035, 0.02]),
      limb(NO, "#3b3440", [side * 0.14, 1.1, 0.66], [side * 0.38, 1.0, 0.62], [0.07, 0.04]),
    ]),
  ],
};

const duckOf = (body: Colour, head: Colour): ThingDef => ({
  extra: [
    ball(NO, body, [0, 0.46, -0.05], [0.33, 0.29, 0.5]),
    limb(NO, body, [0, 0.55, -0.4], [0, 0.78, -0.68], [0.17, 0.04]),
    limb(NO, head, [0, 0.55, 0.27], [0, 0.95, 0.36], [0.17, 0.14]),
    ball(NO, head, [0, 1.02, 0.38], [0.21, 0.21, 0.23]),
    ball(NO, "#f39a26", [0, 0.97, 0.66], [0.13, 0.05, 0.17]),
    ...sides((side) => [
      ball(NO, body, [side * 0.29, 0.52, -0.1], [0.09, 0.19, 0.34]),
      ball(NO, "#ffffff", [side * 0.14, 1.1, 0.52], [0.055, 0.065, 0.05]),
      ball(NO, EYE, [side * 0.155, 1.1, 0.56], [0.03, 0.04, 0.03]),
      limb(NO, "#f39a26", [side * 0.14, 0.25, 0], [side * 0.14, 0.04, 0.02], [0.04, 0.04]),
      box(NO, "#f39a26", [side * 0.14, 0.03, 0.1], [0.09, 0.025, 0.13]),
    ]),
  ],
});
export const duck = duckOf("#fbfaf4", "#fbfaf4");
export const duckling = duckOf("#ffd84a", "#ffe06a");

/** To lie on, and something against the sun. */
export const towel: ThingDef = {
  extra: [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].map((z, index) =>
    box(NO, index % 2 ? "#ffffff" : "#e2574c", [z * 2.6, 0.03, 0], [0.16 * 1.95, 0.03, 0.7]),
  ),
};
export const parasol: ThingDef = {
  extra: [
    tube(NO, "#e8dcc0", [0, 0, 0], [0, 2.7, 0], [0.05, 0.05]),
    ball(NO, "#ffd84a", [0, 2.95, 0], [0.08, 0.08, 0.08]),
    ...ring(8, (x, z, at) => {
      const next = ((at + 1) * Math.PI) / 4;
      const [a, b]: [Vec, Vec] = [
        [x * 1.35, 2.35, z * 1.35],
        [Math.sin(next) * 1.35, 2.35, Math.cos(next) * 1.35],
      ];
      return [plate(NO, at % 2 ? "#ffffff" : "#3f8fd0", [0, 2.9, 0], a, b)];
    }),
  ],
};
/** A map as large as whoever reads it, seen from its back. */
export const chart: ThingDef = {
  extra: [
    box(NO, "#ead9ae", [0, 0.4, 0], [0.62, 0.42, 0.02]),
    ...[-0.62, 0.62].map((x) => tube(NO, "#a9743f", [x, -0.06, 0], [x, 0.86, 0], [0.05, 0.05])),
    limb(NO, "#c0392b", [-0.4, 0.2, 0.03], [-0.05, 0.5, 0.03], [0.03, 0.03]),
    limb(NO, "#c0392b", [-0.05, 0.5, 0.03], [0.2, 0.35, 0.03], [0.03, 0.03]),
    limb(NO, "#c0392b", [0.28, 0.5, 0.03], [0.46, 0.7, 0.03], [0.04, 0.04]),
    limb(NO, "#c0392b", [0.46, 0.5, 0.03], [0.28, 0.7, 0.03], [0.04, 0.04]),
  ],
};
export const hurdle: ThingDef = {
  extra: [
    ...[-0.75, 0.75].map((z) => box(NO, "#8a5a34", [0, 0.42, z], [0.07, 0.42, 0.08])),
    ...[0.32, 0.62].map((up) => box(NO, "#b07a4a", [0, up, 0], [0.04, 0.08, 0.95])),
  ],
};
export const broom: ThingDef = {
  extra: [
    tube(NO, "#a9743f", [0, 0.4, 0], [0, 1.9, 0], [0.05, 0.05]),
    tube(NO, "#d9b45a", [0, 0, 0], [0, 0.5, 0], [0.3, 0.1]),
    tube(NO, "#c0392b", [0, 0.4, 0], [0, 0.47, 0], [0.15, 0.13]),
  ],
};
/** Swept together. */
export const leaves: ThingDef = {
  extra: ring(9, (x, z, at) => [
    ball(
      NO,
      (["#d9822b", "#b5502a", "#e0b040"] as const)[at % 3] ?? "#d9822b",
      [x * 0.3, 0.12 + (at % 3) * 0.1, z * 0.3],
      [0.24, 0.1, 0.2],
    ),
  ]),
};
