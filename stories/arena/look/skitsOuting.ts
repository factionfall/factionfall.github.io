// Scenes with a fishing rod and a chilli pot: two on the title screen, two before a battle. Look at them as pictures:
// `npm run skits -- big-catch too-hot`.
import type { PuffDef } from "../../../src/story/effect.ts";
import type { ActorDef, PreludeDef, SkitCue, SkitDef } from "../../../src/story/skit.ts";
import { box, tube } from "./forms.ts";
import { hook } from "./outing.ts";
import { becomes, cheers, does, drops, falls, getsUp, OUT, type Rest, run, unit, walk } from "./skitCues.ts";

const casts: Rest = { clip: "Throw", lasts: 700 };
const eats: Rest = { clip: "Unarmed_Melee_Attack_Punch_A", lasts: 700 };
/** Out of ears and mouth. */
const flames: readonly PuffDef[] = [
  { many: 16, colours: ["#ffd24a", "#ff8a2c", "#e0401c"], size: [0.3, 0.9], lasts: 700, out: 1.6, up: 1.4 },
];
const dangling = (at: number): ActorDef => ({ thing: hook, ...{ at, high: 1.2, later: true } });
/** Nobody has ever caught anything else. */
const boot: ActorDef = {
  thing: {
    extra: [
      tube("", "#6c4a30", [0, 0.1, 0], [0, 0.72, 0], [0.24, 0.27]),
      box("", "#6c4a30", [0, 0.14, 0.18], [0.36, 0.26, 0.66]),
      box("", "#3a2a20", [0, 0.02, 0.16], [0.4, 0.08, 0.72]),
    ],
  },
  ...{ at: -OUT, later: true },
};
/** To whoever is out there, a moment of nothing, and back with them. */
const fetches = (who: string, at: number, from: number, to: number, back: number): SkitCue[] => [
  { at, who, enters: true, to, hop: 1, lasts: 800 },
  { at: back, who, to: from, hop: 0.6, lasts: 700 },
  { at: back + 700, who, leaves: true },
];

// It was a big one
const bigCatch: SkitDef = {
  id: "big-catch",
  lasts: 15_200,
  still: 5600,
  cast: {
    rod: { thing: "fishing-rod", at: -1, high: 9, later: true },
    bent: { thing: "fishing-rod-worn", at: -1, later: true },
    snapped: { thing: "fishing-rod-snapped", at: -1, later: true },
    line: dangling(-0.6),
    boot,
    dwarf: unit("dwarves.axeman", -OUT),
    troll: unit("orcs.troll", OUT),
  },
  cues: [
    ...drops("rod", 200),
    ...does(
      "dwarf",
      [500, walk(-2.1, 2000)],
      [2600, { face: "right", ...casts }],
      [4700, { face: "right", says: "?", lasts: 600 }],
      [5900, { face: "right", ...casts }],
      [8300, { face: "right", ...cheers, says: "★", lasts: 800 }],
      [9500, { face: "right", says: "!!", hop: 0.6, lasts: 500 }],
      [10_200, run(-OUT, 1900)],
    ),
    // The first one
    ...fetches("line", 2850, -0.6, OUT, 3800),
    { at: 3800, who: "boot", enters: true, to: OUT },
    { at: 3820, who: "boot", to: 0.6, hop: 0.9, rolls: 2, lasts: 800 },
    { at: 5500, who: "boot", to: -OUT, hop: 1.6, rolls: 3, lasts: 1200 },
    ...becomes(4500, "rod", "bent"),
    // The second one
    ...fetches("line", 6150, -0.6, OUT, 7200),
    { at: 7900, who: "line", leaves: true },
    ...becomes(7900, "bent", "snapped"),
    ...does(
      "troll",
      [7200, { ...falls, to: 1.3, hop: 0.8, lasts: 900 }],
      [8400, { ...getsUp, lasts: 800 }],
      [9300, { face: "left", says: "#!", shakes: 0.4, lasts: 700 }],
      [10_300, run(-OUT, 2400)],
    ),
    { at: 13_800, who: "snapped", high: 9, lasts: 800, puff: "step" },
  ],
};

// "Is it hot?" "No, no."
const tooHot: SkitDef = {
  id: "too-hot",
  lasts: 14_800,
  still: 6300,
  cast: {
    full: { thing: "chilli-pot", at: 0, high: 9, later: true },
    low: { thing: "chilli-pot-low", at: 0, later: true },
    none: { thing: "chilli-pot-empty", at: 0, later: true },
    orc: unit("orcs.brawler", -OUT),
    human: unit("humans.swordsman", OUT),
    imp: unit("demons.imp", OUT),
  },
  cues: [
    ...drops("full", 200),
    ...does(
      "human",
      [600, walk(1.4, 2000)],
      [2700, { face: "left", ...eats }],
      // Nobody has to know
      [3600, { face: "left", says: "…", lasts: 900 }],
      [4700, { face: "left", ...cheers, says: "♥", lasts: 700 }],
      [7100, { face: "left", ...cheers, says: "♪", lasts: 900 }],
      [8100, { face: "front", says: "!!", hop: 0.6, lasts: 500, puff: flames }],
      [8700, run(OUT, 1700)],
    ),
    ...becomes(3200, "full", "low"),
    ...does(
      "orc",
      [2000, walk(-1.4, 2400)],
      [4700, { face: "right", says: "?", lasts: 500 }],
      [5400, { face: "right", ...eats }],
      [6250, { face: "front", says: "!!", hop: 0.9, lasts: 600, puff: flames }],
      [7000, { face: "front", hop: 0.9, lasts: 600, puff: flames }],
      [7700, run(-OUT, 1700)],
    ),
    ...becomes(5900, "low", "none"),
    // There are those who were only waiting for the spoon to be free
    ...does(
      "imp",
      [9400, walk(1, 1900)],
      [11_400, { face: "left", says: "…", lasts: 700 }],
      [12_300, run(OUT, 1500)],
    ),
    { at: 13_700, who: "none", high: 9, lasts: 800, puff: "step" },
  ],
};

// The morning was quiet until now
const oldBoot: PreludeDef = {
  id: "old-boot",
  lasts: 9400,
  arrives: 6000,
  still: 3900,
  cast: {
    rod: { thing: "fishing-rod", at: -0.4 },
    line: dangling(0),
    boot,
    bones: unit("necromancers.skeleton", -OUT),
  },
  cues: [
    ...does(
      "bones",
      [200, walk(-1.6, 1800)],
      [2100, { face: "right", ...casts }],
      [3700, { face: "right", says: "★", lasts: 500 }],
      [4400, { face: "right", says: "…", lasts: 800 }],
      [5600, { face: "right", says: "♥", lasts: 500 }],
      [6300, run(-OUT, 1700)],
    ),
    ...fetches("line", 2350, 0, OUT, 3100),
    { at: 3100, who: "boot", enters: true, to: OUT },
    { at: 3120, who: "boot", to: 1, hop: 0.9, rolls: 2, lasts: 800 },
    // One of two is better than none
    { at: 6250, who: "boot", to: -OUT, hop: 0.6, lasts: 1900 },
    { at: 8100, who: "rod", high: 9, lasts: 1000, puff: "step" },
  ],
};

const secondHelping: PreludeDef = {
  id: "second-helping",
  lasts: 9000,
  arrives: 5800,
  still: 3300,
  cast: {
    low: { thing: "chilli-pot-low", at: 0.2 },
    none: { thing: "chilli-pot-empty", at: 0.2, later: true },
    elf: unit("darkelves.blade", OUT),
  },
  cues: [
    ...does(
      "elf",
      [200, walk(1.5, 1900)],
      [2200, { face: "left", ...eats }],
      [3200, { face: "front", says: "!!", hop: 0.9, lasts: 600, puff: flames }],
      [4000, { face: "front", hop: 0.7, lasts: 500, puff: flames }],
      [4800, { face: "left", says: "#!", lasts: 500 }],
      [5500, run(OUT, 1500)],
    ),
    ...becomes(2700, "low", "none"),
    { at: 7700, who: "none", high: 9, lasts: 1000, puff: "step" },
  ],
};

export const outingSkits: readonly SkitDef[] = [bigCatch, tooHot];
export const outingPreludes: readonly PreludeDef[] = [oldBoot, secondHelping];
