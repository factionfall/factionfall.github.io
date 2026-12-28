// What happens now and then on the battlefield before the armies come (`arrives`). Look at them as pictures:
// `npm run skits -- deer sunbather`. Places as in skits.ts, but the ground ends at 9, and whoever is there may be there from
// the beginning. Nobody goes further than 0.6 to the front or the back: the row beside may be a hole.
import type { PreludeDef, SkitCue } from "../../../src/story/skit.ts";
import {
  broom,
  buck,
  buckGrazing,
  chart,
  doe,
  doeGrazing,
  duck,
  duckling,
  hurdle,
  leaves,
  parasol,
  sheep,
  towel,
} from "./animals.ts";
import { cheers, does, falls, getsUp, OUT, run, unit, walk } from "./skitCues.ts";

/** On four legs or two short ones: a way in so many jumps. */
const bounds = (
  who: string,
  at: number,
  to: number,
  lasts: number,
  jumps: number,
  hop: number,
): SkitCue[] => [
  { at, who, to, lasts },
  ...Array.from({ length: jumps }, (_, index) => ({
    ...{ at: at + (index * lasts) / jumps, who, hop, lasts: lasts / jumps },
  })),
];
/** One takes the place of the other, as if it had moved. */
const becomes = (at: number, before: string, after: string): SkitCue[] => [
  { at, who: before, leaves: true },
  { at, who: after, enters: true },
];

// They hear it first, and the smallest one last
const deer: PreludeDef = {
  id: "deer",
  lasts: 8600,
  arrives: 4000,
  still: 2100,
  cast: {
    buck: { thing: buckGrazing, at: -2.6, near: -0.3, face: "right", turns: true },
    buckUp: { thing: buck, at: -2.6, near: -0.3, face: "right", turns: true, later: true },
    doe: { thing: doeGrazing, at: 1, near: -0.5, face: "left", turns: true },
    doeUp: { thing: doe, at: 1, near: -0.5, face: "left", turns: true, later: true },
    fawn: { thing: doeGrazing, at: 3.1, near: 0.6, face: "left", turns: true, size: 0.55 },
    fawnUp: { thing: doe, at: 3.1, near: 0.6, face: "left", turns: true, size: 0.55, later: true },
  },
  cues: [
    ...becomes(1500, "buck", "buckUp"),
    ...does("buckUp", [1700, { says: "?", lasts: 900 }], [2100, { face: "front" }]),
    ...becomes(2900, "buckUp", "buck"),
    ...becomes(4000, "buck", "buckUp"),
    { at: 4000, who: "buckUp", face: "left", says: "!", hop: 0.7, lasts: 380 },
    ...becomes(4250, "doe", "doeUp"),
    { at: 4250, who: "doeUp", face: "right", says: "!", hop: 0.7, lasts: 380 },
    ...bounds("buckUp", 4700, OUT, 2100, 6, 0.9),
    ...bounds("doeUp", 4800, OUT, 1800, 5, 0.9),
    ...becomes(5900, "fawn", "fawnUp"),
    { at: 5900, who: "fawnUp", face: "front", says: "?", lasts: 600 },
    // The wrong way at first
    ...bounds("fawnUp", 6550, 1.6, 350, 1, 0.5),
    { at: 6950, who: "fawnUp", says: "!!", hop: 0.6, lasts: 300 },
    ...bounds("fawnUp", 7250, OUT, 1300, 6, 0.6),
  ],
};

// At last some sun on the bones
const sunbather: PreludeDef = {
  id: "sunbather",
  lasts: 9400,
  arrives: 3300,
  still: 1800,
  cast: {
    towel: { thing: towel, at: 0 },
    parasol: { thing: parasol, at: -1.7, near: -0.4 },
    bones: unit("necromancers.skeleton", 0, { face: "right" }),
  },
  cues: [
    ...does(
      "bones",
      [0, { clip: "Lie_Idle", rounds: 2 }],
      [500, { says: "♪", lasts: 1000 }],
      [1900, { says: "z z z", lasts: 1300 }],
      [3900, { clip: "Lie_Idle", part: [0, 0], lasts: 400 }],
      [4300, { ...getsUp, lasts: 600, face: "front", says: "?" }],
      [5000, { face: "left", says: "?", lasts: 450 }],
      [5500, { face: "right", says: "!", hop: 0.6, lasts: 400 }],
      [6000, run(OUT, 1700)],
      // Not without it
      [7750, run(-1.1, 750)],
      [8520, run(OUT, 860)],
    ),
    ...does("towel", [6000, { to: OUT, lasts: 1700 }]),
    ...does("parasol", [8520, { to: OUT, lasts: 880, high: 0.5 }]),
  ],
};

// Three of the horde, and what they are afraid of
const duckHunt: PreludeDef = {
  id: "duck-hunt",
  lasts: 8800,
  arrives: 5000,
  still: 2100,
  cast: {
    first: unit("orcs.basher", -OUT),
    second: unit("orcs.brawler", -OUT, { near: 0.4 }),
    third: unit("orcs.thrower", -OUT, { near: -0.4 }),
    duck: { thing: duck, at: -OUT, turns: true },
  },
  cues: [
    ...does("first", [200, run(OUT, 3300)], [1500, { says: "!!!", lasts: 1000 }]),
    ...does("second", [600, run(OUT, 3300)], [1900, { says: "!!", lasts: 1000 }]),
    ...does(
      "third",
      [1000, run(2.2, 2300)],
      [3300, { ...falls, says: "★", lasts: 500 }],
      [4000, { ...getsUp, face: "left", lasts: 500 }],
      [4550, { says: "!!!", hop: 0.8, lasts: 350 }],
      [4950, run(OUT, 1300)],
    ),
    ...bounds("duck", 1500, 0.9, 3000, 12, 0.18),
    { at: 4550, who: "duck", hop: 0.4, says: "!", lasts: 380 },
    // It has won, and leaves the field to others
    { at: 5400, who: "duck", face: "front", says: "♥", lasts: 900 },
    ...bounds("duck", 6500, -OUT, 2200, 10, 0.18),
  ],
};

// It must be here somewhere
const wayfarer: PreludeDef = {
  id: "wayfarer",
  lasts: 9800,
  arrives: 5200,
  still: 2600,
  cast: {
    mage: unit("humans.archmage", -3.4, { face: "right" }),
    chart: { thing: chart, at: -3.4, before: 0.6, high: 0.95 },
  },
  cues: [
    ...does(
      "mage",
      [200, walk(-0.4, 1500)],
      [1800, { face: "front", says: "?", lasts: 1100 }],
      [3000, { face: "left", says: "…", lasts: 500 }],
      [3600, { face: "right", says: "…", lasts: 500 }],
      [4200, { face: "front", ...cheers, says: "!", lasts: 900 }],
      [5700, { face: "left", says: "?", lasts: 600 }],
      [6400, { face: "right", says: "?", lasts: 600 }],
      [7100, { face: "front", says: "…", lasts: 700 }],
      [7900, run(-OUT, 1800)],
    ),
    ...does(
      "chart",
      [200, { to: -0.4, lasts: 1500 }],
      // The other way round it makes no more sense
      [2300, { rolls: 0.5, lasts: 500 }],
      [3300, { rolls: 0.5, lasts: 500 }],
      [7100, { high: 3.4, lasts: 400 }],
      [7500, { high: 0, lasts: 500, rolls: 1 }],
      [8200, { leaves: true, puff: "step" }],
    ),
  ],
};

// Whoever counts them must not lie down
const jumps = (who: string, at: number): SkitCue[] => [
  ...bounds(who, at, -0.9, 900, 3, 0.25),
  { at: at + 900, who, to: 0.9, lasts: 480 },
  { at: at + 900, who, hop: 1.15, lasts: 480 },
  ...bounds(who, at + 1400, OUT, 1700, 6, 0.25),
];
const counting: PreludeDef = {
  id: "counting",
  lasts: 10_200,
  arrives: 6100,
  still: 1750,
  cast: {
    hurdle: { thing: hurdle, at: 0, near: 0.4 },
    dwarf: unit("dwarves.axeman", 2.7, { near: -0.6, face: "left" }),
    one: { thing: sheep, at: -2.6, near: 0.6, face: "right", turns: true },
    two: { thing: sheep, at: -4.2, near: 0.6, face: "right", turns: true },
    three: { thing: sheep, at: -5.6, near: 0.6, face: "right", turns: true },
    four: { thing: sheep, at: -7, near: 0.6, face: "right", turns: true, size: 0.75 },
  },
  cues: [
    ...jumps("one", 400),
    ...jumps("two", 1700),
    ...jumps("three", 3000),
    ...does(
      "dwarf",
      [1350, { says: "1", lasts: 800 }],
      [2650, { says: "2", lasts: 800 }],
      [3950, { says: "3…", lasts: 800 }],
      [4900, { ...falls, lasts: 900 }],
      [5500, { says: "z z z", lasts: 1900 }],
      [7750, { ...getsUp, says: "!", lasts: 500 }],
      [8350, run(OUT, 1500)],
    ),
    // It has seen how high that is
    ...bounds("four", 4300, -1.1, 1500, 5, 0.2),
    { at: 6000, who: "four", face: "front", says: "…", lasts: 900 },
    { at: 7300, who: "four", face: "right", hop: 0.5, says: "!", lasts: 380 },
    { at: 7750, who: "hurdle", hop: 0.6, lasts: 400, puff: "break", rolls: 0.25 },
    ...bounds("four", 7700, OUT, 2000, 7, 0.25),
    { at: 9500, who: "hurdle", leaves: true, puff: "step" },
  ],
};

// Everything clean, for once
const sweeper: PreludeDef = {
  id: "sweeper",
  lasts: 9400,
  arrives: 4700,
  still: 1500,
  cast: {
    orc: unit("orcs.basher", -2.4, { face: "right" }),
    broom: { thing: broom, at: -1.5, near: 0.4 },
    leaves: { thing: leaves, at: -0.8, near: 0.3 },
  },
  cues: [
    ...[300, 1200, 2100].flatMap((at, index) => [
      { at, who: "orc", clip: "Unarmed_Melee_Attack_Punch_A", lasts: 600, face: "right" as const },
      { at, who: "broom", rolls: 0.08, lasts: 250 },
      { at: at + 250, who: "broom", rolls: -0.08, lasts: 300 },
      { at: at + 200, who: "leaves", to: -0.1 + 0.8 * index, lasts: 400, puff: "step" as const },
      { at: at + 610, who: "orc", to: -1.7 + 0.7 * index, lasts: 280 },
      { at: at + 610, who: "broom", to: -0.8 + 0.7 * index, lasts: 280 },
    ]),
    ...does(
      "orc",
      [3300, { face: "front", ...cheers, says: "♥", lasts: 1100 }],
      [5500, { face: "left", says: "?", lasts: 500 }],
      [6100, { face: "right", says: "?", lasts: 500 }],
      [6700, { face: "front", says: "…", lasts: 800 }],
      [7600, { clip: "Unarmed_Melee_Attack_Kick", face: "right", says: "#!", lasts: 700 }],
      [8350, walk(-OUT, 1000)],
    ),
    // That was for nothing
    ...does("broom", [7850, { to: 5, rolls: 2, lasts: 900, hop: 2 }], [8900, { leaves: true, puff: "step" }]),
    ...does("leaves", [7800, { puff: "step" }], [8900, { leaves: true, puff: "step" }]),
  ],
};

// Always the last one
const ducklings: PreludeDef = {
  id: "ducklings",
  lasts: 9900,
  arrives: 4300,
  still: 2300,
  cast: {
    mother: { thing: duck, at: -2.2, face: "right", turns: true, size: 1.35 },
    one: { thing: duckling, at: -3.5, face: "right", turns: true, size: 0.6 },
    two: { thing: duckling, at: -4.4, face: "right", turns: true, size: 0.6 },
    three: { thing: duckling, at: -5.3, face: "right", turns: true, size: 0.6 },
    last: { thing: duckling, at: -6.4, face: "right", turns: true, size: 0.5 },
  },
  cues: [
    ...bounds("mother", 200, 3.4, 3400, 9, 0.12),
    ...bounds("one", 300, 2.1, 3400, 12, 0.14),
    ...bounds("two", 400, 1.2, 3400, 12, 0.14),
    ...bounds("three", 500, 0.3, 3400, 12, 0.14),
    ...bounds("last", 600, -3.6, 1900, 8, 0.12),
    { at: 2600, who: "last", face: "front", says: "♪", lasts: 1400 },
    { at: 4000, who: "mother", face: "left", says: "?", lasts: 700 },
    { at: 4900, who: "mother", says: "!", hop: 0.5, lasts: 380 },
    ...bounds("one", 5000, OUT, 2000, 9, 0.16),
    ...bounds("two", 5050, OUT, 2100, 9, 0.16),
    ...bounds("three", 5100, OUT, 2200, 9, 0.16),
    // Nobody is left behind
    ...bounds("mother", 5300, -4.6, 1500, 7, 0.2),
    { at: 6500, who: "last", face: "left", says: "!", hop: 0.6, lasts: 400 },
    ...bounds("last", 7000, OUT, 2500, 14, 0.2),
    ...bounds("mother", 7150, OUT, 2500, 11, 0.2),
  ],
};

// What does this button do
const hornblower: PreludeDef = {
  id: "hornblower",
  lasts: 9600,
  arrives: 4500,
  still: 900,
  cast: { dwarf: unit("dwarves.marksman", 0) },
  cues: does(
    "dwarf",
    [400, { ...cheers, says: "♪", lasts: 900, shakes: 0.2 }],
    [1500, { face: "left", says: "…", lasts: 600 }],
    [2200, { face: "right", says: "…", lasts: 600 }],
    [3000, { face: "front", ...cheers, says: "♪ ♪ ♪", lasts: 1400, shakes: 0.7, puff: "push" }],
    [5000, { face: "left", says: "!", lasts: 500 }],
    [5600, { face: "right", says: "!!", lasts: 500 }],
    [6200, { face: "front", says: "…", lasts: 700 }],
    // It was not him
    [7000, { ...walk(1.6, 1000), says: "♪" }],
    [8050, { ...run(OUT, 1500), says: "!!!" }],
  ),
};

export const preludes: readonly PreludeDef[] = [
  ...[deer, sunbather, duckHunt, wayfarer],
  ...[counting, sweeper, ducklings, hornblower],
];
