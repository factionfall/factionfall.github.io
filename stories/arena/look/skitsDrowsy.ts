// Scenes with a boomerang and a camp bed: two on the title screen, two before a battle. Look at them as pictures:
// `npm run skits -- it-comes-back sweet-dreams`.
import type { ActorDef, PreludeDef, SkitCue, SkitDef } from "../../../src/story/skit.ts";
import { boomerang } from "./drowsy.ts";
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
const lies: Rest = { clip: "Lie_Idle", stays: true };
const poof = cloud(4);
/** In the air, flat, as it flies. */
const flying = (at: number): ActorDef => ({
  thing: { extra: boomerang([0, 0, 0], 1, false) },
  ...{ at, high: 1.1, later: true },
});
/** One way of it, turning like a top. */
const whirls = (who: string, at: number, to: number, lasts: number): SkitCue => ({
  ...{ at, who, to, lasts, spins: Math.max(2, Math.round(lasts / 220)) },
});
/** Three breaths, each a little further away. */
const snores = (who: string, at: number, times: number): SkitCue[] =>
  Array.from({ length: times }, (_, index) => ({
    ...{ at: at + index * 1100, who, lasts: 800, says: "z" },
  }));

// It has worked. Only not the way they thought
const itComesBack: SkitDef = {
  id: "it-comes-back",
  lasts: 12_900,
  still: 6700,
  cast: {
    flies: flying(-0.9),
    orc: unit("orcs.brawler", -OUT),
    elf: unit("darkelves.blade", OUT),
  },
  cues: [
    ...does(
      "orc",
      [300, walk(-1.4, 2400)],
      [2900, { face: "right", ...throws }],
      [3600, { face: "right", ...cheers, says: "★", lasts: 900 }],
      [4800, { face: "right", says: "?", lasts: 600 }],
      [5600, { face: "front", says: "…", lasts: 700 }],
      // From behind, as it always does
      [6600, { face: "right", ...falls, to: -0.4, hop: 0.4, says: "!!", puff: poof, lasts: 800 }],
      [8500, { ...getsUp, lasts: 600 }],
      [9200, { face: "right", says: "#!", lasts: 600 }],
      [10_100, run(OUT, 2400)],
    ),
    ...does(
      "elf",
      [1000, walk(2.6, 2000)],
      [3200, { face: "left", says: "!", hop: 0.5, lasts: 500 }],
      [7100, { face: "left", ...cheers, says: "♪", lasts: 1200 }],
      [9500, { face: "left", says: "!", lasts: 400 }],
      [9950, run(OUT, 1500)],
    ),
    { at: 3160, who: "flies", enters: true },
    whirls("flies", 3170, OUT, 1100),
    // Once around everybody, where nobody can see it
    { at: 4400, who: "flies", leaves: true },
    { at: 5500, who: "flies", enters: true, to: -OUT },
    whirls("flies", 5560, -1.6, 1040),
    { at: 6620, who: "flies", leaves: true },
  ],
};

// One bed, and two who were tired
const sweetDreams: SkitDef = {
  id: "sweet-dreams",
  lasts: 15_800,
  still: 7300,
  cast: {
    made: { thing: "camp-bed", at: 0, high: 9, later: true },
    used: { thing: "camp-bed-rumpled", at: 0, later: true },
    worn: { thing: "camp-bed-broken", at: 0, later: true },
    dwarf: unit("dwarves.axeman", -OUT),
    bones: unit("necromancers.skeleton", OUT),
  },
  cues: [
    ...drops("made", 200),
    ...does(
      "dwarf",
      [700, walk(-1.3, 2300)],
      [3100, { face: "right", says: "♥", lasts: 500 }],
      [3700, { to: 0, high: 0.62, hop: 0.7, lasts: 500 }],
      [4250, { face: "front", ...lies }],
      // Whoever lies on the edge flies furthest
      [9200, { ...falls, to: -2.2, near: 1.3, high: 0, hop: 1.1, says: "!!", lasts: 900 }],
      [11_000, { ...getsUp, lasts: 600 }],
      [11_700, { face: "right", says: "#!", lasts: 600 }],
      [12_500, run(OUT, 2400)],
    ),
    ...becomes(4250, "made", "used"),
    ...snores("dwarf", 4700, 4),
    ...does(
      "bones",
      [4300, walk(1.5, 2400)],
      [6900, { face: "left", says: "…", lasts: 900 }],
      [8100, { face: "left", hop: 0.2, lasts: 300 }],
      [8600, { to: 0.1, high: 0.7, hop: 1.5, lasts: 600 }],
      [9200, { ...falls, to: 2, high: 0, hop: 1.1, says: "!!", lasts: 900 }],
      [11_200, { ...getsUp, lasts: 500 }],
      [11_900, { face: "left", says: "!", lasts: 400 }],
      [12_350, run(OUT, 1700)],
    ),
    ...becomes(9200, "used", "worn"),
    { at: 9210, who: "worn", hop: 0.3, lasts: 300, shakes: 0.4, puff: poof },
    { at: 14_900, who: "worn", high: 9, lasts: 700, puff: "step" },
  ],
};

// Practice
const firstThrow: PreludeDef = {
  id: "first-throw",
  lasts: 9000,
  arrives: 5900,
  still: 4300,
  cast: {
    rack: { thing: "boomerang-rack", at: 0.2 },
    flies: flying(-0.9),
    human: unit("humans.guard", -OUT),
  },
  cues: [
    ...does(
      "human",
      [200, walk(-1.3, 2000)],
      [2400, { face: "right", ...throws }],
      [3200, { face: "right", ...cheers, says: "★", lasts: 700 }],
      // This time he has thought of it, and still
      [4000, { face: "left", says: "!", lasts: 250 }],
      [4260, { ...falls, to: -0.7, hop: 0.4, says: "!!", puff: poof, lasts: 700 }],
      [5600, { ...getsUp, lasts: 500 }],
      [6200, run(-OUT, 1700)],
    ),
    { at: 2660, who: "flies", enters: true },
    whirls("flies", 2670, OUT, 700),
    { at: 3380, who: "flies", leaves: true },
    { at: 3400, who: "flies", enters: true, to: -OUT },
    whirls("flies", 3420, -1.5, 840),
    { at: 4270, who: "flies", leaves: true },
    { at: 7600, who: "rack", high: 9, lasts: 1000, puff: "step" },
  ],
};

// The armies come early today
const alarmClock: PreludeDef = {
  id: "alarm-clock",
  lasts: 9800,
  arrives: 6200,
  still: 2200,
  cast: {
    bed: { thing: "camp-bed-rumpled", at: 0 },
    orc: unit("orcs.brawler", 0, { high: 0.62, face: "front" }),
    imp: unit("demons.imp", OUT),
  },
  cues: [
    ...does("orc", [0, { face: "front", ...lies }]),
    ...snores("orc", 300, 3),
    ...does(
      "imp",
      [900, walk(1.5, 2000)],
      [3100, { face: "left", says: "…", lasts: 400 }],
      [3650, { face: "left", hop: 0.9, says: "!!", lasts: 500 }],
      [4200, { face: "left", ...cheers, says: "♪", lasts: 900 }],
      [5900, run(OUT, 1400)],
    ),
    ...does(
      "orc",
      [3900, { ...falls, to: -1.7, near: 1.3, high: 0, hop: 1.2, says: "!!", lasts: 800 }],
      [5300, { ...getsUp, lasts: 500 }],
      [5850, { face: "right", says: "#!", lasts: 400 }],
      [6300, run(OUT, 2000)],
    ),
    { at: 3900, who: "bed", hop: 0.3, lasts: 300, shakes: 0.3 },
    { at: 8300, who: "bed", high: 9, lasts: 1000, puff: "step" },
  ],
};

export const drowsySkits: readonly SkitDef[] = [itComesBack, sweetDreams];
export const drowsyPreludes: readonly PreludeDef[] = [firstThrow, alarmClock];
