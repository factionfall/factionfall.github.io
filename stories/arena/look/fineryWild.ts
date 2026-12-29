// The small things of those who do not go to a tailor: hides and trophies of the orcs, rags and wrappings of the undead, chains
// and embers of the demons. By what somebody wears, as in fineryPieces.ts. Places as in story/model.ts: seen from a joint,
// [right, up, forward].
import type { PartDef, Vec } from "../../../src/story/figure.ts";
import type { Colour } from "../../../src/story/types.ts";
import { each } from "./fineryPieces.ts";
import { ball, box, limb, plate, ring, sides, tube } from "./forms.ts";
import { GOLD } from "./peoples.ts";

const TOOTH: Colour = "#f3e8cc";
const IRON: Colour = "#8b8782";
const HIDE: Colour = "#6a4629";
const FUR: Colour = "#a98558";
const NIGHT: Colour = "#241a17";
const WAR: Colour = "#c8412c";

/** A place on the outside of a head, by the angle from straight ahead. */
const onHead = (angle: number, up: number, wide = 0.525): Vec => [
  Math.sin(angle) * wide,
  up,
  Math.cos(angle) * wide,
];

/** A small skull, looking ahead. */
const trophy = (bone: string, [x, y, z]: Vec, size: number): PartDef[] => [
  ball(bone, TOOTH, [x, y, z], [size, size, size * 0.8]),
  box(bone, TOOTH, [x, y - size * 0.95, z + size * 0.2], [size * 0.55, size * 0.35, size * 0.45]),
  ...sides((side) => [
    ball(
      bone,
      NIGHT,
      [x + side * size * 0.4, y - size * 0.05, z + size * 0.68],
      [size * 0.26, size * 0.3, size * 0.2],
    ),
  ]),
];

/** Orcs: a rope with a skull for a belt, teeth around the neck, war paint, and fur on the boots. */
export const inHides = (rank: number): PartDef[] => [
  tube("hips", HIDE, [0, 0.05, 0], [0, 0.15, 0], [0.43, 0.425]),
  tube("hips", FUR, [0, 0.085, 0], [0, 0.115, 0], [0.445, 0.445]),
  ...trophy("hips", [0, 0.09, 0.46], 0.085),
  // Scraps of hide that hang from it
  ...sides((side) => [
    plate(
      "hips",
      HIDE,
      [side * 0.2, 0.07, 0.4],
      [side * 0.4, 0.07, 0.22],
      [side * 0.42, -0.14, 0.26],
      [side * 0.33, -0.09, 0.35],
      [side * 0.25, -0.2, 0.43],
    ),
  ]),
  // Teeth on a string
  ...[-3, -2, -1, 0, 1, 2, 3].map((at) => {
    const angle = at * 0.27;
    const [x, z] = [Math.sin(angle) * 0.36, Math.cos(angle) * 0.36];
    const long = 0.13 - Math.abs(at) * 0.014;
    const y = 0.08 + Math.abs(at) * 0.02;
    return limb("chest", TOOTH, [x, y, z], [x * 1.08, y - long, z * 1.1], [0.032, 0.005]);
  }),
  ...sides((side) =>
    [0.27, 0.36].map((up) =>
      limb("head", WAR, onHead(side * 0.62, up), onHead(side * 1.0, up - 0.05), [0.026, 0.014]),
    ),
  ),
  ...each((side) => [
    tube(`lowerarm.${side}`, HIDE, [0, 0.06, 0], [0, 0.2, 0], [0.145, 0.155]),
    tube(`lowerarm.${side}`, IRON, [0, 0.11, 0], [0, 0.145, 0], [0.162, 0.164]),
    tube(`lowerleg.${side}`, FUR, [0, -0.03, 0], [0, 0.04, 0], [0.17, 0.15]),
    ...ring(6, (x, z) => [
      limb(`lowerleg.${side}`, FUR, [x * 0.14, 0.0, z * 0.14], [x * 0.2, -0.1, z * 0.2], [0.05, 0.01]),
    ]),
  ]),
  ...(rank > 1
    ? // Spikes on the wrists
      each((side) =>
        ring(5, (x, z) => [
          limb(
            `lowerarm.${side}`,
            TOOTH,
            [x * 0.15, 0.127, z * 0.15],
            [x * 0.25, 0.14, z * 0.25],
            [0.025, 0.003],
          ),
        ]),
      )
    : []),
  ...(rank > 2 ? sides((side) => trophy("hips", [side * 0.36, 0.0, 0.3], 0.065)) : []),
];

const LINEN: Colour = "#b9ad8e";
const MOULD: Colour = "#7d7a5c";
const RUST: Colour = "#8a5a3c";
export const SOUL: Colour = "#8dfff0";

/** Links on a line, turned one against the other. */
const chain = (bone: string, paint: Colour, from: Vec, to: Vec, links: number): PartDef[] =>
  Array.from({ length: links }, (_, at): PartDef => {
    const on = (part: number): Vec => [
      from[0] + (to[0] - from[0]) * part,
      from[1] + (to[1] - from[1]) * part,
      from[2] + (to[2] - from[2]) * part,
    ];
    return limb(
      bone,
      paint,
      on(at / links),
      on((at + 0.8) / links),
      at % 2 ? [0.018, 0.018] : [0.034, 0.034],
    );
  });

const wrapped = (bone: string, width: number, from: number, turns: number): PartDef[] =>
  Array.from({ length: turns }, (_, at) => {
    const up = from + at * 0.055;
    return tube(bone, at % 2 ? MOULD : LINEN, [0, up, 0], [0, up + 0.045, 0], [width, width * 1.04]);
  });

/** Undead: wrappings that come loose, rust, a chain that was meant to hold them, and a light where the heart was. */
export const inRags = (rank: number): PartDef[] => [
  tube("hips", MOULD, [0, 0.07, 0], [0, 0.17, 0], [0.4, 0.4]),
  box("hips", RUST, [0, 0.12, 0.395], [0.09, 0.07, 0.025]),
  box("hips", NIGHT, [0, 0.12, 0.422], [0.045, 0.032, 0.01]),
  // Never the same on both sides: whoever wrapped them ran out of linen
  ...wrapped("lowerarm.l", 0.105, 0.02, 4),
  ...wrapped("upperarm.r", 0.115, 0.06, 3),
  ...wrapped("lowerleg.r", 0.125, -0.09, 3),
  plate("lowerarm.l", LINEN, [0.1, 0.05, 0], [0.12, 0.11, 0.02], [0.3, 0.06, 0.06], [0.24, 0.0, 0.05]),
  ...[-0.3, -0.16, 0.18, 0.32].map((x, at) =>
    plate(
      "hips",
      at % 2 ? LINEN : MOULD,
      [x - 0.06, 0.08, 0.41 - Math.abs(x) * 0.45],
      [x + 0.06, 0.08, 0.41 - Math.abs(x) * 0.45],
      [x + 0.045, -0.13 - at * 0.02, 0.45 - Math.abs(x) * 0.45],
      [x - 0.02, -0.07, 0.44 - Math.abs(x) * 0.45],
      [x - 0.055, -0.17 + at * 0.02, 0.45 - Math.abs(x) * 0.45],
    ),
  ),
  ...chain("hips", RUST, [-0.4, 0.08, 0.1], [-0.3, -0.3, 0.3], 6),
  ...(rank > 1
    ? [
        ball("spine", SOUL, [0, 0.26, 0.36], [0.05, 0.065, 0.035]),
        ...chain("spine", RUST, [0.3, 0.42, 0.26], [-0.34, 0.02, 0.32], 9),
      ]
    : []),
  ...(rank > 2
    ? ring(9, (x, z, at) => [
        limb(
          "chest",
          RUST,
          [x * 0.27, 0.13, z * 0.27],
          [x * 0.33, at % 2 ? 0.25 : 0.32, z * 0.33],
          [0.03, 0.005],
        ),
      ])
    : []),
];

const CHAR: Colour = "#3a2a2c";
const BRASS: Colour = "#c98a3a";
export const EMBER: Colour = "#ffc048";

/** A crack with fire behind it. */
const crack = (bone: string, ...points: readonly Vec[]): PartDef[] =>
  points.slice(1).map((to, at) => limb(bone, EMBER, points[at] as Vec, to, [0.02, 0.014]));

/** Demons: chains and brass, thorns out of the arms, a ring in the nose, and skin that breaks open over the fire. */
export const inChains = (rank: number): PartDef[] => [
  tube("hips", CHAR, [0, 0.05, 0], [0, 0.17, 0], [0.425, 0.42]),
  ...ring(10, (x, z, at) =>
    at === 0 ? [] : [ball("hips", BRASS, [x * 0.43, 0.11, z * 0.43], [0.03, 0.03, 0.03])],
  ),
  // The buckle is a flame
  ball("hips", BRASS, [0, 0.11, 0.43], [0.1, 0.1, 0.04]),
  ball("hips", EMBER, [0, 0.09, 0.46], [0.05, 0.05, 0.03]),
  limb("hips", EMBER, [0, 0.1, 0.465], [0.012, 0.2, 0.465], [0.036, 0.004]),
  ...sides((side) => chain("hips", BRASS, [side * 0.13, 0.05, 0.43], [side * 0.38, 0.05, 0.24], 4)),
  ...sides((side) =>
    crack("head", onHead(side * 0.75, 0.62, 0.5), onHead(side * 0.62, 0.52, 0.52), onHead(side * 0.8, 0.44)),
  ),
  limb("head", BRASS, [-0.045, 0.2, 0.53], [0, 0.155, 0.56], [0.016, 0.016]),
  limb("head", BRASS, [0.045, 0.2, 0.53], [0, 0.155, 0.56], [0.016, 0.016]),
  ...each((side, out) => [
    tube(`lowerarm.${side}`, CHAR, [0, 0.05, 0], [0, 0.21, 0], [0.145, 0.16]),
    tube(`lowerarm.${side}`, BRASS, [0, 0.19, 0], [0, 0.23, 0], [0.165, 0.168]),
    ...[0.08, 0.16].map((up) =>
      limb(
        `lowerarm.${side}`,
        TOOTH,
        [out * 0.03, up, -0.13],
        [out * 0.05, up - 0.05, -0.25],
        [0.035, 0.004],
      ),
    ),
    tube(`lowerleg.${side}`, CHAR, [0, -0.03, 0], [0, 0.05, 0], [0.165, 0.14]),
    ball(`lowerleg.${side}`, BRASS, [0, 0.01, 0.145], [0.035, 0.035, 0.02]),
  ]),
  ...(rank > 1
    ? [
        ...chain("spine", BRASS, [0.3, 0.44, 0.27], [-0.36, 0.02, 0.33], 6),
        ...chain("spine", BRASS, [-0.3, 0.44, 0.27], [0.36, 0.02, 0.33], 6),
        ball("spine", GOLD, [-0.02, 0.24, 0.39], [0.065, 0.065, 0.03]),
        ball("spine", EMBER, [-0.02, 0.24, 0.41], [0.038, 0.038, 0.025]),
      ]
    : []),
  ...(rank > 2
    ? sides((side) =>
        [0.0, 0.14, 0.28].map((up) =>
          limb("chest", CHAR, [side * 0.12, up, -0.3], [side * 0.2, up + 0.12, -0.52], [0.05, 0.004]),
        ),
      )
    : []),
];
