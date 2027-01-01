// Scenes with cakes and the tub: two on the title screen, two before a battle. Look at them as pictures: `npm run skits -- last-piece bubble-bath`.
import type { ActorDef, PreludeDef, SkitCue, SkitDef } from "../../../src/story/skit.ts";
import { ball } from "./forms.ts";
import {
  becomes,
  cheers,
  cloud,
  does,
  drops,
  falls,
  getsUp,
  OUT,
  type Rest,
  run,
  unit,
  walk,
} from "./skitCues.ts";

const throws: Rest = { clip: "Unarmed_Melee_Attack_Punch_A", lasts: 520 };
/** In the air: cream, and the cherry ahead. */
const flying = (at: number): ActorDef => ({
  thing: {
    extra: [
      ball("", "#fff4e4", [0, 0, 0], [0.3, 0.26, 0.3]),
      ball("", "#d8283c", [0, 0.26, 0], [0.1, 0.1, 0.1]),
    ],
  },
  ...{ at, high: 1.2, later: true },
});
/** From the stand into a face. */
const flies = (who: string, at: number, to: number, lasts = 420): SkitCue[] => [
  { at, who, enters: true, to, hop: 0.7, lasts },
  { at: at + lasts, who, leaves: true },
];
const splash = cloud(4);

// Three cakes, two friends, and nobody had asked who wanted the last one
const lastPiece: SkitDef = {
  id: "last-piece",
  lasts: 15_400,
  still: 4150,
  cast: {
    three: { thing: "cake-stand", at: 0, high: 9, later: true },
    two: { thing: "cake-stand-two", at: 0, later: true },
    one: { thing: "cake-stand-one", at: 0, later: true },
    none: { thing: "cake-stand-empty", at: 0, later: true },
    first: flying(0),
    second: flying(0),
    human: unit("humans.swordsman", -OUT),
    dwarf: unit("dwarves.axeman", OUT),
    bones: unit("necromancers.skeleton", -OUT),
  },
  cues: [
    ...drops("three", 200),
    ...does(
      "human",
      [700, walk(-1.3, 2200)],
      [3000, { face: "right", says: "♥", lasts: 500 }],
      [3600, { face: "right", ...throws }],
      [4700, { face: "right", ...cheers, says: "★", lasts: 900 }],
      [6900, { ...falls, to: -2.3, hop: 0.4, says: "!!", puff: splash, lasts: 800 }],
      [8600, { ...getsUp, lasts: 600 }],
      [9300, { face: "right", says: "#!", lasts: 500 }],
      [9900, run(OUT, 2300)],
    ),
    ...does(
      "dwarf",
      [800, walk(1.4, 2200)],
      [3100, { face: "left", says: "♥", lasts: 500 }],
      [4150, { ...falls, to: 2.3, hop: 0.4, says: "!!", puff: splash, lasts: 800 }],
      [5300, { ...getsUp, lasts: 500 }],
      [5850, walk(1.3, 350)],
      [6300, { face: "left", ...throws }],
      [7500, { face: "left", ...cheers, says: "★", lasts: 900 }],
      [9500, { face: "left", says: "!", lasts: 400 }],
      [9900, run(OUT, 1800)],
    ),
    ...flies("first", 3750, 1.4),
    ...becomes(3750, "three", "two"),
    ...flies("second", 6480, -1.3),
    ...becomes(6480, "two", "one"),
    // Whoever waits long enough gets what they want
    ...does(
      "bones",
      [10_400, walk(-0.9, 1700)],
      [12_200, { face: "right", says: "♥", lasts: 700 }],
      [13_300, { face: "front", ...cheers, says: "★", lasts: 700 }],
      [14_000, run(-OUT, 1300)],
    ),
    ...becomes(13_000, "one", "none"),
    { at: 14_700, who: "none", high: 9, lasts: 600, puff: "step" },
  ],
};

// He only bathes once a year
const bubbleBath: SkitDef = {
  id: "bubble-bath",
  lasts: 13_200,
  still: 3900,
  cast: {
    tub: { thing: "wash-tub", at: -0.4, high: 9, later: true },
    orc: unit("orcs.brawler", OUT),
    elf: unit("darkelves.blade", -OUT),
  },
  cues: [
    ...drops("tub", 100, 0.5),
    ...does(
      "orc",
      [500, run(0.9, 1500)],
      [2100, { to: -0.4, high: 0.55, hop: 1, lasts: 600, puff: splash }],
      [2900, { face: "front", ...cheers, says: "♪", lasts: 1000 }],
      [4200, { face: "front", ...cheers, says: "♥", lasts: 1000 }],
      // The tub stays behind, the bath is over
      [6350, { ...falls, to: 3.2, high: 0, hop: 0.5, says: "!!", lasts: 1100 }],
      [8600, { ...getsUp, lasts: 600 }],
      [9300, { face: "left", says: "#!", lasts: 600 }],
      [10_000, run(-OUT, 2500)],
    ),
    ...does(
      "elf",
      [3000, walk(-1.7, 2200)],
      [5300, { face: "right", says: "…", lasts: 600 }],
      [6000, { face: "right", clip: "Unarmed_Melee_Attack_Kick", lasts: 600 }],
      [7300, { face: "right", ...cheers, says: "★", lasts: 1000 }],
      [9500, { face: "right", says: "!", lasts: 400 }],
      [9900, run(-OUT, 1700)],
    ),
    { at: 6250, who: "tub", to: OUT + 1, rolls: 3, hop: 0.3, lasts: 2400, shakes: 0.4, puff: splash },
  ],
};

// Nobody knows whose birthday it was
const birthday: PreludeDef = {
  id: "birthday",
  lasts: 9200,
  arrives: 5800,
  still: 3300,
  cast: {
    one: { thing: "cake-stand-one", at: 0.5 },
    none: { thing: "cake-stand-empty", at: 0.5, later: true },
    cake: flying(0.5),
    human: unit("humans.guard", OUT),
    imp: unit("demons.imp", -OUT),
  },
  cues: [
    ...does(
      "imp",
      [200, walk(-0.7, 1900)],
      [2200, { face: "right", says: "♥", lasts: 500 }],
      [3250, { ...falls, to: -1.9, hop: 0.4, says: "!!", puff: splash, lasts: 800 }],
      [5000, { ...getsUp, lasts: 600 }],
      [5700, { face: "right", says: "#!", lasts: 500 }],
      [6300, run(-OUT, 1700)],
    ),
    ...does(
      "human",
      [300, walk(1.7, 2000)],
      [2650, { face: "left", ...throws }],
      [3700, { face: "left", ...cheers, says: "★", lasts: 900 }],
      [5900, run(OUT, 1700)],
    ),
    ...flies("cake", 2830, -0.7),
    ...becomes(2830, "one", "none"),
    { at: 7600, who: "none", high: 9, lasts: 1000, puff: "step" },
  ],
};

// The floor is clean now, and so is he
const washDay: PreludeDef = {
  id: "wash-day",
  lasts: 9600,
  arrives: 6000,
  still: 3100,
  cast: {
    tub: { thing: "wash-tub", at: 0.3 },
    dwarf: unit("dwarves.axeman", -OUT),
  },
  cues: [
    ...does(
      "dwarf",
      [200, walk(-0.9, 1900)],
      [2200, { face: "right", clip: "Unarmed_Melee_Attack_Kick", lasts: 600 }],
      [3000, { face: "right", ...cheers, says: "★", lasts: 800 }],
      [4000, run(0.6, 600)],
      [4600, { ...falls, to: 3, hop: 0.6, spins: 1, says: "!!", lasts: 1100 }],
      [6500, { ...getsUp, lasts: 600 }],
      [7200, run(OUT, 1600)],
    ),
    { at: 2450, who: "tub", to: OUT + 1, rolls: 3, hop: 0.3, lasts: 2300, puff: splash },
  ],
};

export const slapstickSkits: readonly SkitDef[] = [lastPiece, bubbleBath];
export const slapstickPreludes: readonly PreludeDef[] = [birthday, washDay];
