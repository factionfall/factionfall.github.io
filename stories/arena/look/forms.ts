// The shapes of those who have merged (fused.ts): what a herald carries on its back, what a bulwark is built like, and what a
// striker rides or crawls on. For each faction another one that fits its name, so that no two of them have the same outline.
// Places as in story/model.ts: seen from a joint, [right, up, forward].
import type { Paint, PartDef, Vec } from "../../../src/story/figure.ts";
import type { JointDef, ModelDef } from "../../../src/story/model.ts";
import type { Colour } from "../../../src/story/types.ts";
import { GOLD, shine } from "./peoples.ts";

/** What a form adds to the figure below it. */
export type Form = Pick<ModelDef, "extra" | "halos" | "joints" | "lift"> & {
  /** Percent of the usual size. Missing = 100. */
  readonly wide?: number;
  readonly high?: number;
  /** Instead of its own legs. */
  readonly legless?: true;
};

export const ball = (bone: string, paint: Paint, at: Vec, size: Vec): PartDef => ({
  ...{ shape: "ball", bone, paint, at, size },
});
export const box = (bone: string, paint: Paint, at: Vec, size: Vec): PartDef => ({
  ...{ shape: "box", bone, paint, at, size },
});
export const limb = (
  bone: string,
  paint: Paint,
  from: Vec,
  to: Vec,
  width: readonly [number, number],
): PartDef => ({
  ...{ shape: "limb", bone, paint, from, to, width },
});
export const tube = (
  bone: string,
  paint: Paint,
  from: Vec,
  to: Vec,
  width: readonly [number, number],
): PartDef => ({
  ...{ shape: "tube", bone, paint, from, to, width },
});
export const plate = (bone: string, paint: Paint, ...points: readonly Vec[]): PartDef => ({
  ...{ shape: "plate", bone, paint, points },
});
/** The same on the left and on the right. */
export const sides = (make: (side: 1 | -1) => readonly PartDef[]): PartDef[] => [...make(1), ...make(-1)];
/** In a ring around the upright axis: `count` places, starting in front. */
export const ring = (
  count: number,
  make: (x: number, z: number, at: number) => readonly PartDef[],
): PartDef[] =>
  Array.from({ length: count }, (_, at) => {
    const angle = (at * 2 * Math.PI) / count;
    return make(Math.sin(angle), Math.cos(angle), at);
  }).flat();

// Heralds: something large on the back that is seen from afar

/** Two bows full of feathers, as winged riders wore them. */
const featherWings = (): Form => ({
  extra: sides((side) => {
    const bow: Vec[] = [
      [side * 0.25, -0.25, -0.42],
      [side * 0.55, 0.7, -0.62],
      [side * 0.75, 1.45, -0.5],
      [side * 0.95, 1.85, -0.05],
    ];
    return [
      ...bow.slice(1).map((to, at) => limb("chest", GOLD, bow[at] as Vec, to, [0.07, 0.06])),
      ...[0, 1, 2, 3, 4, 5, 6].map((at) => {
        const [y, x] = [0.1 + at * 0.27, 0.36 + at * 0.085];
        const long = 0.62 + at * 0.05;
        return plate(
          "chest",
          at % 2 ? "faction" : "#f6f1e4",
          [side * x, y, -0.5],
          [side * (x + long), y + 0.12, -0.72],
          [side * (x + long + 0.1), y - 0.08, -0.74],
          [side * (x + 0.05), y - 0.24, -0.5],
        );
      }),
    ];
  }),
});
/** One large drum on the back, a small one at each side, and feathers over all. */
const drums = (): Form => ({
  extra: [
    tube("chest", "#8a4b26", [0, 0.35, -0.35], [0, 0.35, -1.0], [0.72, 0.72]),
    tube("chest", "#ead9b0", [0, 0.35, -1.0], [0, 0.35, -1.06], [0.66, 0.66]),
    ...ring(8, (x, y) => [
      limb(
        "chest",
        "#ead9b0",
        [x * 0.72, 0.35 + y * 0.72, -0.36],
        [x * 0.74, 0.35 + y * 0.74, -1.0],
        [0.04, 0.04],
      ),
    ]),
    ...sides((side) => [
      tube("hips", "#8a4b26", [side * 0.58, -0.1, 0.05], [side * 0.58, 0.32, 0.05], [0.22, 0.27]),
      tube("hips", "#ead9b0", [side * 0.58, 0.32, 0.05], [side * 0.58, 0.36, 0.05], [0.25, 0.25]),
    ]),
    ...[-2, -1, 0, 1, 2].map((at) =>
      plate(
        "chest",
        at % 2 ? "#f5ecd2" : "faction",
        [at * 0.2, 0.95, -0.6],
        [at * 0.42 - 0.13, 1.75 - Math.abs(at) * 0.13, -0.72],
        [at * 0.48, 2.05 - Math.abs(at) * 0.15, -0.76],
        [at * 0.42 + 0.13, 1.75 - Math.abs(at) * 0.13, -0.72],
      ),
    ),
  ],
});
/** A crescent, open to the top. */
const moon = (glow: Colour): Form => {
  const at = (angle: number, far: number): Vec => [
    Math.sin(angle) * far,
    0.75 - Math.cos(angle) * far,
    -0.62,
  ];
  const steps = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4];
  const wide = (step: number) => 0.02 + 0.17 * Math.cos((step / 5) * (Math.PI / 2));
  return {
    extra: [
      ...steps.map((step) =>
        limb("chest", "#efe6ff", at(step * 0.5, 1.12), at((step + 1) * 0.5, 1.12), [
          wide(step),
          wide(step + 1),
        ]),
      ),
      ...sides((side) => [
        ball("chest", glow, [side * 0.45, 1.75, -0.6], [0.09, 0.09, 0.09]),
        ball("chest", glow, [side * 0.95, 0.1, -0.7], [0.07, 0.07, 0.07]),
      ]),
    ],
    halos: shine(glow, [0, 0.9, -0.62], "chest", 2.2),
  };
};
/** Fingers of horn with skin between them. */
const batWings = (skin: Paint, bones: Paint, torn = false): Form => ({
  extra: sides((side) => {
    const root: Vec = [side * 0.2, 0.15, -0.35];
    const wrist: Vec = [side * 0.95, 1.25, -0.75];
    const ends: Vec[] = [
      [side * 1.75, 1.35, -0.85],
      [side * 1.75, 0.45, -0.95],
      [side * 1.2, -0.15, -0.9],
      [side * 0.55, -0.35, -0.7],
    ];
    return [
      limb("chest", bones, root, wrist, [0.1, 0.07]),
      limb("chest", bones, wrist, [side * 0.95, 1.65, -0.7], [0.06, 0.01]),
      ...ends.map((end) => limb("chest", bones, wrist, end, [0.05, 0.015])),
      ...ends.slice(1).flatMap((end, at) => {
        const before = ends[at] as Vec;
        const dip = torn ? 0.5 : 0.24;
        const middle = [0, 1, 2].map(
          (axis) => (((end[axis] ?? 0) + (before[axis] ?? 0)) / 2) * (1 - dip) + (wrist[axis] ?? 0) * dip,
        ) as unknown as Vec;
        return [plate("chest", skin, wrist, before, middle, end)];
      }),
      plate("chest", skin, wrist, ends[3] as Vec, root),
    ];
  }),
});
/** Pipes of an organ with a horn at each end. */
const pipes = (glow: Colour): Form => ({
  extra: [
    box("chest", "#6b4a33", [0, 0.1, -0.55], [0.72, 0.35, 0.2]),
    ...[-3, -2, -1, 0, 1, 2, 3].flatMap((at) => {
      const top = 1.95 - Math.abs(at) * 0.24;
      return [
        tube("chest", at % 2 ? GOLD : "#d9c9a0", [at * 0.2, 0.3, -0.58], [at * 0.24, top, -0.62], [0.1, 0.1]),
        tube("chest", glow, [at * 0.24, top, -0.62], [at * 0.24, top + 0.05, -0.62], [0.12, 0.13]),
      ];
    }),
    ...sides((side) => [
      limb("chest", GOLD, [side * 0.65, 0.1, -0.5], [side * 1.0, 0.35, -0.25], [0.07, 0.1]),
      tube("chest", GOLD, [side * 0.98, 0.34, -0.27], [side * 1.25, 0.62, 0.3], [0.1, 0.34]),
      tube("chest", "#3a2a1c", [side * 1.24, 0.61, 0.29], [side * 1.26, 0.63, 0.32], [0.28, 0.28]),
    ]),
  ],
  halos: shine(glow, [0, 1.9, -0.6], "chest", 1.4),
});
/** A gallows behind one shoulder with a bell on it, and a small one on the other side. */
const bell = (glow: Colour): Form => {
  const hung = (x: number, top: number, big: number): PartDef[] => [
    tube("chest", "#5f8f86", [x, top, -0.35], [x, top - 0.3 * big, -0.35], [0.12 * big, 0.36 * big]),
    tube(
      "chest",
      "#5f8f86",
      [x, top - 0.3 * big, -0.35],
      [x, top - 0.8 * big, -0.35],
      [0.36 * big, 0.46 * big],
    ),
    tube("chest", GOLD, [x, top - 0.8 * big, -0.35], [x, top - 0.95 * big, -0.35], [0.52 * big, 0.58 * big]),
    ball("chest", glow, [x, top - 1.02 * big, -0.35], [0.16 * big, 0.17 * big, 0.16 * big]),
  ];
  return {
    extra: [
      limb("chest", "#4a4038", [0, -0.4, -0.45], [0, 1.85, -0.5], [0.1, 0.09]),
      limb("chest", "#4a4038", [-1.15, 1.68, -0.42], [1.2, 1.68, -0.42], [0.08, 0.08]),
      limb("chest", "#4a4038", [0, 1.2, -0.48], [0.55, 1.66, -0.43], [0.06, 0.06]),
      ...hung(1.02, 1.62, 1),
      ...hung(-0.98, 1.62, 0.62),
    ],
    halos: shine(glow, [1.02, 0.55, -0.35], "chest", 1.4),
  };
};

// Bulwarks: broad, and built like something that nobody pushes over

/** Heavy hands for all of them. */
const fists = (paint: Paint, big: number): PartDef[] =>
  ["wrist.l", "wrist.r"].map((bone) => ball(bone, paint, [0, 0, 0], [big, big * 1.15, big]));

/** A tower with battlements, and the head looks out. */
const castle = (): Form => ({
  extra: [
    tube("chest", "#b9b2a5", [0, -0.62, 0], [0, 0.22, 0], [0.66, 0.74]),
    tube("chest", "#8f897e", [0, 0.2, 0], [0, 0.34, 0], [0.86, 0.86]),
    ...ring(8, (x, z) => [box("chest", "#b9b2a5", [x * 0.76, 0.46, z * 0.76], [0.14, 0.15, 0.14])]),
    box("chest", "#3a2a1c", [0, -0.3, 0.64], [0.16, 0.26, 0.08]),
    ...sides((side) => [
      box("chest", "faction", [side * 0.42, -0.12, 0.6], [0.1, 0.24, 0.04]),
      tube("chest", "#b9b2a5", [side * 0.92, -0.15, -0.35], [side * 0.92, 0.75, -0.35], [0.24, 0.24]),
      tube("chest", "faction", [side * 0.92, 0.75, -0.35], [side * 0.92, 1.3, -0.35], [0.34, 0.01]),
    ]),
    ...fists("#8f897e", 0.24),
  ],
  wide: 104,
});
/** A back of rock with grass on it. */
const rocks = (): Form => ({
  extra: [
    ball("chest", "#7d766c", [0, 0.25, -0.5], [0.95, 0.85, 0.62]),
    ball("chest", "#8d8a86", [0.45, 0.75, -0.55], [0.5, 0.42, 0.42]),
    ball("chest", "#6d675f", [-0.5, 0.6, -0.6], [0.48, 0.5, 0.42]),
    ball("chest", "#6f9a48", [0, 1.0, -0.6], [0.55, 0.16, 0.4]),
    ...sides((side) => [
      ball("chest", "#8d8a86", [side * 0.72, 0.18, 0.02], [0.42, 0.36, 0.42]),
      limb("chest", "#f5ecd2", [side * 0.8, 0.4, 0], [side * 1.2, 0.95, 0.1], [0.14, 0.01]),
    ]),
    ...fists("#7d766c", 0.34),
  ],
  wide: 108,
});
/** Shards that grow out of back and shoulders. */
const crystals = (glow: Colour): Form => ({
  extra: [
    ball("chest", "#2a2440", [0, 0, -0.12], [0.62, 0.5, 0.5]),
    ...[
      [0, 1.75, -0.95, 0.24],
      [0.55, 1.45, -0.85, 0.2],
      [-0.6, 1.3, -0.85, 0.22],
      [1.15, 0.95, -0.4, 0.2],
      [-1.15, 1.05, -0.4, 0.18],
      [1.25, 0.3, -0.15, 0.17],
      [-1.25, 0.25, -0.15, 0.19],
    ].flatMap(([x = 0, y = 0, z = 0, width = 0], at): PartDef[] => {
      const paint = at % 2 ? glow : "#4a3b78";
      const waist: Vec = [x * 0.72, y * 0.66, z * 0.8];
      return [
        limb("chest", paint, [x * 0.35, 0, z * 0.4], waist, [width * 0.7, width]),
        limb("chest", paint, waist, [x, y, z], [width, 0.01]),
      ];
    }),
    ...fists("#4a3b78", 0.24),
  ],
  halos: shine(glow, [0, 0.7, -0.7], "chest", 1.7),
});
/** A gate of black stone, and what burns behind it. */
const gate = (glow: Colour): Form => ({
  extra: [
    ...sides((side) => [
      box("chest", "#3a2326", [side * 0.92, 0.3, -0.55], [0.22, 1.05, 0.24]),
      limb("chest", "#3a2326", [side * 0.95, 1.3, -0.55], [side * 0.62, 1.85, -0.55], [0.26, 0.24]),
      limb("chest", "#3a2326", [side * 0.62, 1.85, -0.55], [0, 2.08, -0.55], [0.24, 0.24]),
      limb("chest", "#efe0c0", [side * 1.0, 1.3, -0.5], [side * 1.45, 1.85, -0.35], [0.15, 0.01]),
      box("chest", glow, [side * 0.92, 0.55, -0.29], [0.06, 0.4, 0.03]),
    ]),
    plate(
      ...(["chest", glow] as const),
      ...([
        [-0.75, -0.6, -0.6],
        [0.75, -0.6, -0.6],
        [0.75, 1.3, -0.6],
        [0, 1.9, -0.6],
        [-0.75, 1.3, -0.6],
      ] satisfies Vec[]),
    ),
    ...fists("#3a2326", 0.32),
  ],
  halos: [...shine(glow, [0, 1.0, -0.5], "chest", 3), ...shine(glow, [0, 0, 0], "wrist.l", 0.9)],
});
/** Plates like a chest, with runes that shine. */
const vault = (glow: Colour): Form => ({
  extra: [
    box("chest", "#4b5c74", [0, -0.24, 0], [0.56, 0.34, 0.5]),
    box("chest", GOLD, [0, 0.11, 0], [0.6, 0.04, 0.54]),
    box("chest", GOLD, [0, -0.58, 0], [0.6, 0.04, 0.54]),
    ...[-1, 1].flatMap((at) => [
      box("chest", glow, [at * 0.36, -0.24, 0.51], [0.04, 0.2, 0.02]),
      box("chest", glow, [at * 0.36 + 0.06, -0.14, 0.51], [0.07, 0.035, 0.02]),
    ]),
    ...sides((side) => [
      box("chest", "#5f728c", [side * 0.8, 0.2, 0], [0.24, 0.2, 0.34]),
      box("chest", GOLD, [side * 0.8, 0.42, 0], [0.27, 0.035, 0.37]),
      box("chest", glow, [side * 0.8, 0.2, 0.35], [0.12, 0.045, 0.02]),
      // Standing stones on the back
      box("chest", "#5f728c", [side * 0.42, 0.75, -0.62], [0.2, 0.75, 0.13]),
      box("chest", glow, [side * 0.42, 1.2, -0.48], [0.05, 0.16, 0.02]),
    ]),
    ...["wrist.l", "wrist.r"].map((bone) => box(bone, "#5f728c", [0, 0.05, 0], [0.2, 0.26, 0.2])),
  ],
  halos: shine(glow, [0, -0.2, 0.6], "chest", 1.2),
});
/** A stone on the back, candles on the shoulders. */
const grave = (glow: Colour): Form => ({
  extra: [
    box("chest", "#7c8288", [0, 0.45, -0.62], [0.78, 1.05, 0.17]),
    tube("chest", "#7c8288", [0, 1.5, -0.79], [0, 1.5, -0.45], [0.78, 0.78]),
    box("chest", "#5c6268", [0, 1.55, -0.82], [0.09, 0.42, 0.05]),
    box("chest", "#5c6268", [0, 1.68, -0.82], [0.28, 0.09, 0.05]),
    box("chest", "faction", [0, 0.6, -0.82], [0.5, 0.24, 0.04]),
    ...sides((side) => [
      box("chest", "#7c8288", [side * 0.72, 0.18, 0], [0.32, 0.14, 0.4]),
      tube("chest", "#efe6cf", [side * 0.8, 0.3, 0.12], [side * 0.8, 0.68, 0.12], [0.1, 0.09]),
      limb("chest", glow, [side * 0.8, 0.68, 0.12], [side * 0.8, 0.92, 0.12], [0.07, 0.01]),
      tube("chest", "#efe6cf", [side * 0.6, 0.3, -0.15], [side * 0.6, 0.52, -0.15], [0.09, 0.08]),
    ]),
    ...fists("#7c8288", 0.27),
  ],
  halos: [...shine(glow, [0.8, 0.85, 0.12], "chest", 0.8), ...shine(glow, [-0.8, 0.85, 0.12], "chest", 0.8)],
});

// Strikers: whoever is this fast does not go on two legs

/** `at`: where the leg begins, seen from the hips. In step with `like`. */
const leg = (name: string, at: Vec, like: "l" | "r"): JointDef => ({
  ...{ name, parent: "hips", at, like: `upperleg.${like}` },
});
type Hide = { readonly fur: Paint; readonly dark: Paint; readonly foot: Paint };

/** Four legs from the belly to the ground. `lift`: as in the form, so that they reach it. */
function legs(lift: number, { fur, foot }: Hide, thick: number): Required<Pick<Form, "extra" | "joints">> {
  const down = 0.41 + lift - 0.12;
  const joints = [
    leg("leg.fl", [0.25, -0.12, 0.28], "l"),
    leg("leg.fr", [-0.25, -0.12, 0.28], "r"),
    leg("leg.bl", [0.27, -0.12, -0.82], "r"),
    leg("leg.br", [-0.27, -0.12, -0.82], "l"),
  ];
  const extra = joints.flatMap(({ name }) => [
    limb(name, fur, [0, 0.05, 0], [0, 0.16 - down, 0], [thick, thick * 0.62]),
    tube(name, foot, [0, 0.18 - down, 0.02], [0, -down, 0.03], [thick * 0.7, thick * 0.95]),
  ]);
  return { joints, extra };
}
/** The legs of whoever sits on it. */
const boots = (paint: Paint): PartDef[] =>
  sides((side) => [
    limb("hips", paint, [side * 0.2, 0.05, 0.05], [side * 0.5, -0.12, 0.22], [0.15, 0.13]),
    limb("hips", paint, [side * 0.5, -0.1, 0.22], [side * 0.52, -0.42, 0.18], [0.13, 0.11]),
    ball("hips", paint, [side * 0.52, -0.46, 0.27], [0.12, 0.09, 0.19]),
  ]);

const horse = (hide: Hide, boot: Paint, glow?: Colour): Form => {
  const { fur, dark } = hide;
  const { joints, extra } = legs(0.62, hide, 0.15);
  return {
    ...{ lift: 0.62, legless: true, joints },
    extra: [
      ...extra,
      ...boots(boot),
      ball("hips", fur, [0, -0.1, -0.28], [0.4, 0.36, 0.82]),
      limb("hips", fur, [0, 0.02, 0.35], [0, 0.55, 0.82], [0.29, 0.2]),
      limb("hips", fur, [0, 0.62, 0.74], [0, 0.4, 1.28], [0.22, 0.13]),
      limb("hips", dark, [0, 0.14, 0.2], [0, 0.78, 0.66], [0.13, 0.12]),
      ...sides((side) => [
        limb("hips", fur, [side * 0.1, 0.76, 0.74], [side * 0.14, 1.0, 0.72], [0.07, 0.01]),
        ball("hips", glow ?? "#15151a", [side * 0.17, 0.62, 0.9], [0.05, 0.06, 0.06]),
      ]),
      // Cloth in the colour of the faction, and the tail
      ...sides((side) => [
        plate(
          ...(["hips", "faction"] as const),
          ...([
            [side * 0.1, 0.27, -0.75],
            [side * 0.1, 0.27, 0.12],
            [side * 0.45, -0.32, 0.1],
            [side * 0.45, -0.42, -0.72],
          ] satisfies Vec[]),
        ),
      ]),
      limb("hips", dark, [0, 0.05, -1.0], [0, -0.1, -1.3], [0.09, 0.13]),
      limb("hips", dark, [0, -0.1, -1.29], [0, -0.6, -1.35], [0.13, 0.03]),
    ],
  };
};
/** Bones only, and light where the heart would be. */
const boneHorse = (glow: Colour): Form => {
  const hide = { fur: "#e6dcc4", dark: glow, foot: "#4a4643" } as const;
  const { joints, extra } = legs(0.66, hide, 0.09);
  return {
    ...{ lift: 0.66, legless: true, joints },
    extra: [
      ...extra,
      ...boots("#4a4643"),
      limb("hips", hide.fur, [0, 0.06, 0.4], [0, 0.06, -1.0], [0.1, 0.09]),
      ...[0.25, 0, -0.25, -0.5].flatMap((z) =>
        sides((side) => [
          limb("hips", hide.fur, [side * 0.05, 0.06, z], [side * 0.38, -0.14, z], [0.05, 0.05]),
          limb("hips", hide.fur, [side * 0.38, -0.12, z], [side * 0.16, -0.42, z], [0.05, 0.02]),
        ]),
      ),
      ball("hips", hide.fur, [0, 0, -0.85], [0.3, 0.2, 0.22]),
      limb("hips", hide.fur, [0, 0.05, 0.38], [0, 0.66, 0.78], [0.1, 0.09]),
      limb("hips", hide.fur, [0, 0.7, 0.68], [0, 0.42, 1.34], [0.2, 0.1]),
      limb("hips", hide.fur, [0, 0.46, 0.8], [0, 0.26, 1.2], [0.1, 0.06]),
      ...sides((side) => [ball("hips", glow, [side * 0.16, 0.66, 0.86], [0.06, 0.07, 0.07])]),
      // Mane and tail of cold fire
      ...[0, 1, 2, 3].map((at) =>
        limb(
          "hips",
          glow,
          [0, 0.2 + at * 0.17, 0.42 + at * 0.1],
          [0, 0.42 + at * 0.2, 0.08 + at * 0.12],
          [0.09, 0.01],
        ),
      ),
      limb("hips", glow, [0, 0.05, -1.0], [0, 0.1, -1.55], [0.11, 0.01]),
    ],
    halos: [...shine(glow, [0, -0.15, -0.15], "hips", 1.5), ...shine(glow, [0, 0.65, 0.95], "hips", 0.7)],
  };
};
/** Low, broad, and with tusks as long as an arm. */
const boar = (): Form => {
  const hide = { fur: "#5d4636", dark: "#33261f", foot: "#1f1a18" } as const;
  const { joints, extra } = legs(0.42, hide, 0.19);
  return {
    ...{ lift: 0.42, legless: true, joints },
    extra: [
      ...extra,
      ...boots("#79a445"),
      ball("hips", hide.fur, [0, -0.04, -0.25], [0.56, 0.44, 0.88]),
      ball("hips", hide.fur, [0, 0.06, 0.72], [0.42, 0.4, 0.45]),
      tube("hips", "#c98f7a", [0, -0.04, 1.05], [0, -0.06, 1.3], [0.22, 0.19]),
      ...sides((side) => [
        limb("hips", "#f5ecd2", [side * 0.22, -0.16, 1.02], [side * 0.5, -0.02, 1.3], [0.1, 0.08]),
        limb("hips", "#f5ecd2", [side * 0.5, -0.03, 1.3], [side * 0.46, 0.45, 1.42], [0.08, 0.01]),
        limb("hips", hide.dark, [side * 0.26, 0.34, 0.66], [side * 0.46, 0.62, 0.6], [0.12, 0.02]),
        ball("hips", "#ffd24a", [side * 0.22, 0.2, 1.06], [0.05, 0.05, 0.05]),
        box("hips", "faction", [side * 0.53, -0.02, -0.3], [0.05, 0.22, 0.34]),
      ]),
      ...[0, 1, 2, 3].map((at) =>
        limb(
          "hips",
          hide.dark,
          [0, 0.3, -0.35 - at * 0.2],
          [0, 0.72 - at * 0.08, -0.5 - at * 0.24],
          [0.12, 0.01],
        ),
      ),
    ],
    wide: 104,
  };
};
/** Eight legs like blades. */
const spider = (glow: Colour): Form => {
  const [shell, edge] = ["#2a2440", "#b9a9e6"] as const;
  const places = [0.42, 0.14, -0.14, -0.42] as const;
  const joints = places.flatMap((z, at) => [
    leg(`leg.l${at}`, [0.3, -0.05, z], at % 2 ? "r" : "l"),
    leg(`leg.r${at}`, [-0.3, -0.05, z], at % 2 ? "l" : "r"),
  ]);
  return {
    ...{ lift: 0.42, legless: true, joints },
    extra: [
      ...joints.flatMap(({ name, at: [x, , z] }) => {
        const [side, forward] = [Math.sign(x), z * 1.5];
        const knee: Vec = [side * 0.62, 0.42, forward * 0.6];
        return [
          limb(name, shell, [0, 0, 0], knee, [0.1, 0.08]),
          limb(name, edge, knee, [side * 1.0, -0.78, forward], [0.1, 0.015]),
        ];
      }),
      ball("hips", shell, [0, 0, 0.02], [0.44, 0.27, 0.5]),
      ball("hips", shell, [0, 0.16, -0.95], [0.6, 0.5, 0.66]),
      ball("hips", "faction", [0, 0.48, -0.95], [0.3, 0.22, 0.42]),
      limb("hips", glow, [0, 0.16, -1.5], [0, 0.0, -1.78], [0.12, 0.01]),
      ...sides((side) => [
        limb("hips", edge, [side * 0.14, -0.05, 0.46], [side * 0.1, -0.3, 0.72], [0.09, 0.01]),
        ball("hips", glow, [side * 0.16, 0.12, 0.47], [0.07, 0.07, 0.07]),
      ]),
    ],
    halos: shine(glow, [0, 0.45, -0.95], "hips", 1.2),
  };
};
/** The belly of a snake, coiled once around where it stands. */
const serpent = (glow: Colour): Form => {
  const [scale, belly] = ["#8f2a20", "#f0b060"] as const;
  const coil = Array.from({ length: 11 }, (_, at) => {
    const angle = Math.PI + at * 0.62;
    const far = 0.46 + at * 0.035;
    return [
      Math.sin(angle) * far,
      -0.62 - Math.min(at, 3) * 0.05,
      Math.cos(angle) * far - 0.12,
    ] satisfies Vec;
  });
  const thick = (at: number) => 0.27 - at * 0.017;
  const [start = [0, 0, 0] as Vec] = coil;
  const end = coil.at(-1) ?? start;
  return {
    ...{ lift: 0.5, legless: true },
    extra: [
      limb("hips", scale, [0, 0.14, 0], [0, -0.3, 0.12], [0.38, 0.35]),
      limb("hips", scale, [0, -0.26, 0.12], start, [0.35, thick(0)]),
      limb("hips", belly, [0, 0.12, 0.12], [0, -0.32, 0.26], [0.29, 0.25]),
      ball("hips", scale, start, [0.28, 0.27, 0.28]),
      ...coil
        .slice(1)
        .flatMap((to, at) => [
          limb("hips", at % 2 ? scale : "faction", coil[at] as Vec, to, [thick(at), thick(at + 1)]),
          limb(
            "hips",
            belly,
            [to[0], to[1] + thick(at) * 0.6, to[2]],
            [to[0] * 1.05, to[1] + 0.36, to[2] * 1.05],
            [0.07, 0.01],
          ),
        ]),
      limb("hips", glow, end, [end[0] * 1.15, end[1] + 0.55, end[2] + 0.25], [0.1, 0.01]),
    ],
    halos: shine(glow, [end[0] * 1.1, end[1] + 0.4, end[2] + 0.2], "hips", 0.8),
  };
};
/** Four wheels, a boiler behind and a funnel that smokes no more than it has to. */
const wagon = (glow: Colour): Form => ({
  ...{ lift: 0.42, legless: true },
  extra: [
    box("hips", "#6b4a33", [0, -0.12, -0.2], [0.46, 0.13, 0.86]),
    box("hips", "faction", [0, 0.06, 0.42], [0.5, 0.24, 0.1]),
    ...sides((side) =>
      [0.32, -0.76].flatMap((z) => {
        const big = z > 0 ? 0.36 : 0.46;
        const y = big - 0.83;
        return [
          tube("hips", "#3a3d42", [side * 0.5, y, z], [side * 0.7, y, z], [big, big]),
          tube("hips", GOLD, [side * 0.7, y, z], [side * 0.74, y, z], [big * 0.72, big * 0.7]),
          tube("hips", "#3a3d42", [side * 0.74, y, z], [side * 0.8, y, z], [big * 0.24, big * 0.2]),
        ];
      }),
    ),
    tube("hips", "#7c5a34", [0, 0.32, -0.42], [0, 0.32, -1.1], [0.4, 0.4]),
    tube("hips", GOLD, [0, 0.32, -0.55], [0, 0.32, -0.63], [0.43, 0.43]),
    tube("hips", GOLD, [0, 0.32, -0.95], [0, 0.32, -1.03], [0.43, 0.43]),
    ball("hips", glow, [0, 0.32, -1.08], [0.26, 0.26, 0.1]),
    tube("hips", "#3a3d42", [0.22, 0.6, -0.95], [0.22, 1.55, -0.98], [0.12, 0.14]),
    tube("hips", "#3a3d42", [0.22, 1.5, -0.98], [0.22, 1.72, -0.98], [0.15, 0.25]),
    // A ram in front
    ...sides((side) => [limb("hips", "#98a4aa", [side * 0.4, -0.2, 0.55], [0, -0.3, 1.05], [0.13, 0.04])]),
  ],
  halos: shine(glow, [0, 0.32, -1.15], "hips", 1.1),
});

export type FormName = "herald" | "bulwark" | "striker";
type Forms = Readonly<Record<FormName, (glow: Colour) => Form>>;

const HORSE: Hide = { fur: "#efe9dc", dark: "#c9b98f", foot: "#4a4038" };

export const FORMS: Readonly<
  Record<"humans" | "orcs" | "darkelves" | "demons" | "dwarves" | "necromancers", Forms>
> = {
  humans: { herald: featherWings, bulwark: castle, striker: () => horse(HORSE, "#98a4aa") },
  orcs: { herald: drums, bulwark: rocks, striker: boar },
  darkelves: { herald: moon, bulwark: crystals, striker: spider },
  demons: { herald: () => batWings("#7a1a16", "#efe0c0"), bulwark: gate, striker: serpent },
  dwarves: { herald: pipes, bulwark: vault, striker: wagon },
  necromancers: { herald: bell, bulwark: grave, striker: boneHorse },
};
