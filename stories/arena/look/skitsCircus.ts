// Scenes with a cannon and a hungry plant: two on the title screen, two before a battle. Look at them as pictures: `npm run skits -- flyer loot`.
import type { PreludeDef, SkitDef } from "../../../src/story/skit.ts";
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
  stamps,
  unit,
  walk,
} from "./skitCues.ts";

const kick: Rest = { clip: "Unarmed_Melee_Attack_Kick", lasts: 520 };

// What goes up comes down, only not where one thinks
const flyer: SkitDef = {
  id: "flyer",
  lasts: 14_200,
  still: 4300,
  cast: {
    cannon: { thing: "circus-cannon-last", at: -0.6, high: 9, later: true },
    empty: { thing: "circus-cannon-empty", at: -0.6, later: true },
    imp: unit("demons.imp", -OUT),
    dwarf: unit("dwarves.axeman", OUT),
  },
  cues: [
    ...drops("cannon", 200),
    ...does(
      "imp",
      [500, walk(-1.9, 2000)],
      [2600, { face: "right", says: "?", lasts: 500 }],
      [3200, { face: "right", ...kick }],
      [3500, { high: 9, to: 3.1, lasts: 900, says: "!!" }],
      // It takes a while
      [9000, { high: 0, lasts: 420 }],
      [9420, { ...falls, lasts: 700, says: "★ ★", hop: 0.3 }],
      [11_000, { ...getsUp, lasts: 600 }],
      [11_650, { ...cheers, says: "♥", lasts: 800 }],
      [12_500, run(-OUT, 1650)],
    ),
    { at: 3480, who: "cannon", shakes: 0.8, puff: cloud(10) },
    ...becomes(3500, "cannon", "empty"),
    ...does(
      "dwarf",
      [3700, walk(1.6, 2600)],
      [6400, { face: "left", says: "?", lasts: 600 }],
      [7200, { face: "front", says: "…", lasts: 900 }],
      [8500, { says: "!", lasts: 400 }],
      [9450, { face: "right", says: "!!", hop: 0.6, lasts: 400 }],
      [10_200, run(OUT, 1800)],
    ),
    { at: 9420, who: "imp", shakes: 0.5, puff: "step" },
    { at: 13_000, who: "empty", high: 9, lasts: 900, puff: "step" },
    { at: 13_920, who: "empty", leaves: true },
  ],
};

// Whoever steals from others should look where the way home leads
const loot: SkitDef = {
  id: "loot",
  lasts: 13_600,
  still: 5600,
  cast: {
    hungry: { thing: "snapjaw", at: 0.5, high: 9, later: true },
    full: { thing: "snapjaw-full", at: 0.5, later: true },
    chest: { thing: "chest", at: -OUT - 0.9 },
    thief: unit("robbers.cutpurse", -OUT, { near: 0.9 }),
    chief: unit("robbers.chief", -OUT, { near: 0.9 }),
  },
  cues: [
    ...drops("hungry", 100, 0.1),
    // Pushed along behind, and always a look back
    { at: 500, who: "chest", to: -0.5, lasts: 3400 },
    ...does(
      "thief",
      [500, walk(-1.5, 3200)],
      [3800, { face: "left", says: "…", lasts: 700 }],
      [4700, { face: "right", says: "?", lasts: 500 }],
      [5500, { face: "right", says: "!!", hop: 0.6, lasts: 400 }],
      [6400, { face: "front", says: "…", lasts: 900 }],
      [8700, { face: "left", says: "!!", lasts: 400 }],
      [9200, run(OUT, 2100)],
    ),
    { at: 5000, who: "chest", to: 0.45, high: 0.7, lasts: 380 },
    { at: 5400, who: "chest", leaves: true },
    ...becomes(5400, "hungry", "full"),
    { at: 5420, who: "full", shakes: 0.4, hop: 0.2, lasts: 300 },
    { at: 7400, who: "full", hop: 0.25, lasts: 300, puff: cloud(3) },
    ...does(
      "chief",
      [6700, walk(-2.4, 2000)],
      [8800, { face: "right", says: "#!", lasts: 700 }],
      [9600, run(OUT, 2500)],
    ),
    ...stamps("chief", 6900, 4, 480, 0.25),
    { at: 12_300, who: "full", high: 9, lasts: 900, puff: "step" },
    { at: 13_220, who: "full", leaves: true },
  ],
};

// The rest of the army takes the stairs
const airMail: PreludeDef = {
  id: "air-mail",
  lasts: 9200,
  arrives: 5600,
  still: 3000,
  cast: {
    human: unit("humans.swordsman", -OUT),
    orc: unit("orcs.brawler", -0.1, { high: 9, later: true }),
  },
  cues: [
    ...does(
      "human",
      [200, walk(-1.3, 1900)],
      [2200, { face: "front", says: "?", lasts: 600 }],
      [3500, { face: "right", says: "!!", hop: 0.6, lasts: 400 }],
      [4600, { face: "right", says: "…", lasts: 700 }],
      [6300, run(-OUT, 2100)],
    ),
    ...does(
      "orc",
      [2800, { enters: true, high: 0, lasts: 420 }],
      [3220, { ...falls, lasts: 600, says: "★ ★" }],
      [4500, { ...getsUp, lasts: 600 }],
      [5200, { face: "left", ...cheers, says: "♥", lasts: 900 }],
      [6400, run(OUT, 2200)],
    ),
    { at: 3220, who: "orc", shakes: 0.8, puff: cloud(8) },
  ],
};

// Somebody has to look after the flowers
const gardener: PreludeDef = {
  id: "gardener",
  lasts: 9600,
  arrives: 6000,
  still: 3600,
  cast: {
    hungry: { thing: "snapjaw", at: 0.4 },
    full: { thing: "snapjaw-full", at: 0.4, later: true },
    elf: unit("darkelves.witch", -OUT),
  },
  cues: [
    ...does(
      "elf",
      [200, walk(-0.9, 2000)],
      [2400, { face: "right", says: "♥", lasts: 700 }],
      [3200, { face: "right", clip: "Unarmed_Melee_Attack_Punch_A", lasts: 600 }],
      [3700, { says: "!!", hop: 0.6, lasts: 400 }],
      [4400, { face: "right", says: "#!", lasts: 700 }],
      [5400, { face: "front", says: "…", lasts: 700 }],
      [6500, run(-OUT, 2200)],
    ),
    ...becomes(3550, "hungry", "full"),
    { at: 3560, who: "full", shakes: 0.3, hop: 0.25, lasts: 300 },
    { at: 5000, who: "full", hop: 0.2, lasts: 260 },
    { at: 7600, who: "full", high: 9, lasts: 1000, puff: "step" },
    { at: 8620, who: "full", leaves: true },
  ],
};

export const circusSkits: readonly SkitDef[] = [flyer, loot];
export const circusPreludes: readonly PreludeDef[] = [airMail, gardener];
