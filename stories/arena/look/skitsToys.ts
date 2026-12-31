// Scenes with the box and the goat: two on the title screen, two before a battle. Look at them as pictures: `npm run skits -- unboxing blame`.
import type { PreludeDef, SkitCue, SkitDef } from "../../../src/story/skit.ts";
import {
  becomes,
  bounds,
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

const pokes: Rest = { clip: "Unarmed_Melee_Attack_Punch_A", lasts: 520 };
/** Off the stage, over head and heels. */
const flies = (to: number): Rest => ({
  clip: "Death_A",
  stays: true,
  to,
  hop: 1.6,
  rolls: 2,
  lasts: 1300,
  says: "!!",
});
/** It jumps a little whenever its lid opens. */
const pops = (who: string, at: number): SkitCue => ({
  at,
  who,
  shakes: 0.6,
  hop: 0.3,
  lasts: 260,
  puff: "strike",
});

// One learns nothing from the misfortune of others
const unboxing: SkitDef = {
  id: "unboxing",
  lasts: 14_800,
  still: 4100,
  cast: {
    full: { thing: "jack-box", at: 0, high: 9, later: true },
    last: { thing: "jack-box-last", at: 0, later: true },
    empty: { thing: "jack-box-sprung", at: 0, later: true },
    orc: unit("orcs.brawler", -OUT),
    dwarf: unit("dwarves.marksman", OUT),
  },
  cues: [
    ...drops("full", 200),
    ...does(
      "orc",
      [700, walk(-1.1, 2300)],
      [3100, { face: "right", says: "♥", lasts: 500 }],
      [3600, { face: "right", ...pokes }],
      [3950, flies(-OUT)],
    ),
    pops("full", 3930),
    ...becomes(4250, "full", "last"),
    ...does(
      "dwarf",
      [4600, walk(1.2, 2500)],
      [7200, { face: "left", ...cheers, says: "★", lasts: 900 }],
      [8400, { face: "left", says: "?", lasts: 700 }],
      // From this side nothing can happen
      [9400, { face: "left", ...pokes }],
      [9750, flies(OUT)],
    ),
    pops("last", 9730),
    ...becomes(10_050, "last", "empty"),
    { at: 11_200, who: "empty", hop: 0.2, lasts: 260 },
    { at: 11_700, who: "empty", hop: 0.15, lasts: 240 },
    { at: 13_300, who: "empty", high: 9, lasts: 900, puff: "step" },
    { at: 14_220, who: "empty", leaves: true },
  ],
};

// It was only standing there
const blame: SkitDef = {
  id: "blame",
  lasts: 14_600,
  still: 5150,
  cast: {
    goat: { thing: "scapegoat", at: 0.1, high: 9, later: true },
    cross: { thing: "scapegoat-cross", at: 0.1, later: true },
    human: unit("humans.swordsman", OUT),
    orc: unit("orcs.basher", -OUT),
  },
  cues: [
    ...drops("goat", 100, 0.15),
    { at: 1700, who: "goat", hop: 0.12, lasts: 260 },
    ...does(
      "human",
      [500, walk(1.2, 2300)],
      [3000, { face: "left", says: "#!", lasts: 700 }],
      [5300, { face: "left", ...cheers, says: "♥", lasts: 900 }],
      [6900, { face: "left", says: "?", lasts: 500 }],
      [7700, { ...falls, to: 3.4, hop: 1.2, rolls: 1, says: "!!", lasts: 900 }],
      [9700, { ...getsUp, lasts: 600 }],
      [10_400, run(OUT, 1500)],
    ),
    ...does(
      "orc",
      [600, walk(-1.2, 2300)],
      [3700, { face: "right", says: "#!", lasts: 700 }],
      [4700, { face: "right", clip: "2H_Melee_Attack_Chop", lasts: 900 }],
      [6000, { face: "front", says: "…", lasts: 800 }],
      [8700, { face: "right", ...cheers, says: "★", lasts: 900 }],
      [9900, { face: "right", says: "!!", hop: 0.6, lasts: 400 }],
      [10_500, run(-OUT, 2000)],
    ),
    { at: 5130, who: "goat", shakes: 0.5, hop: 0.25, lasts: 260, puff: "strike" },
    ...becomes(5500, "goat", "cross"),
    { at: 6400, who: "cross", hop: 0.15, lasts: 260, puff: cloud(3) },
    { at: 7400, who: "cross", to: 0.7, lasts: 260 },
    { at: 7660, who: "cross", to: 0.1, lasts: 500, shakes: 0.5 },
    ...bounds("cross", 10_900, -OUT - 0.5, 2300, 5, 0.4),
  ],
};

// For whom it was we will never know
const parcel: PreludeDef = {
  id: "parcel",
  lasts: 9400,
  arrives: 5900,
  still: 3750,
  cast: {
    full: { thing: "jack-box", at: 0.2 },
    last: { thing: "jack-box-last", at: 0.2, later: true },
    bones: unit("necromancers.skeleton", -OUT),
  },
  cues: [
    ...does(
      "bones",
      [200, walk(-0.9, 2000)],
      [2300, { face: "right", says: "?", lasts: 500 }],
      [3000, { face: "right", ...pokes }],
      [3400, { ...falls, to: -3.4, hop: 0.8, rolls: 2, says: "!!", lasts: 1000 }],
      [5000, { ...getsUp, lasts: 600 }],
      [5700, { face: "right", says: "#!", lasts: 600 }],
      [6500, run(-OUT, 1700)],
    ),
    pops("full", 3380),
    ...becomes(3700, "full", "last"),
    { at: 7600, who: "last", high: 9, lasts: 1000, puff: "step" },
    { at: 8620, who: "last", leaves: true },
  ],
};

// Milking time, but not everybody agrees
const milkingTime: PreludeDef = {
  id: "milking-time",
  lasts: 9800,
  arrives: 6200,
  still: 2500,
  cast: {
    goat: { thing: "scapegoat", at: 0.6 },
    cross: { thing: "scapegoat-cross", at: 0.6, later: true },
    dwarf: unit("dwarves.shieldbearer", -OUT),
  },
  cues: [
    ...does(
      "dwarf",
      [200, walk(-0.7, 2000)],
      [2300, { face: "right", says: "♥", lasts: 700 }],
      [3300, { face: "right", ...pokes }],
      [4300, { face: "front", says: "…", lasts: 600 }],
      [5000, { ...falls, to: -3, hop: 0.5, rolls: 1, says: "!!", lasts: 900 }],
      [6600, { ...getsUp, lasts: 600 }],
      [7300, run(-OUT, 1700)],
    ),
    { at: 3600, who: "goat", hop: 0.25, lasts: 260 },
    ...becomes(3900, "goat", "cross"),
    { at: 4700, who: "cross", to: -0.1, lasts: 280 },
    { at: 4980, who: "cross", to: 0.6, lasts: 600, shakes: 0.5 },
    ...bounds("cross", 7000, OUT + 0.5, 2200, 5, 0.35),
  ],
};

export const toySkits: readonly SkitDef[] = [unboxing, blame];
export const toyPreludes: readonly PreludeDef[] = [parcel, milkingTime];
