// Scenes on the title screen with snowballs and a dragon. Look at them as pictures: `npm run skits -- rolling hush`.
import type { SkitDef } from "../../../src/story/skit.ts";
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

// It gets bigger each time, and the last one to kick it is not the one who began
const rolling: SkitDef = {
  id: "rolling",
  lasts: 13_400,
  still: 6900,
  cast: {
    small: { thing: "snowball", at: -2, high: 9, later: true },
    large: { thing: "snowball-large", at: -0.4, later: true },
    giant: { thing: "snowball-giant", at: 1.2, later: true },
    imp: unit("demons.imp", -OUT),
    troll: unit("orcs.troll", OUT),
  },
  cues: [
    ...drops("small", 200, 0.1),
    ...does(
      "imp",
      [600, walk(-2.9, 2200)],
      [2900, { face: "right", says: "♪", lasts: 500 }],
      [3500, kick],
      [4400, { ...cheers, says: "♥", lasts: 700 }],
      [5150, walk(-1.4, 700)],
      [5900, kick],
      [6800, { ...cheers, says: "♥", lasts: 900 }],
      [9000, { says: "?", lasts: 500 }],
      [9750, { says: "!!", hop: 0.6, lasts: 350 }],
      [10_150, run(-OUT, 1750)],
    ),
    ...does("small", [3760, { to: -0.4, lasts: 700, rolls: 1 }]),
    ...becomes(4460, "small", "large"),
    ...does("large", [6160, { to: 1.2, lasts: 700, rolls: 1 }]),
    ...becomes(6860, "large", "giant"),
    ...does(
      "troll",
      [6000, walk(2.6, 2300)],
      [8400, { face: "left", says: "?", lasts: 600 }],
      [9100, { face: "front", says: "…", lasts: 500 }],
      [9750, { face: "left", ...kick, says: "#!" }],
      [10_700, { ...cheers, says: "♥", lasts: 900 }],
      [11_800, walk(OUT, 1500)],
    ),
    ...stamps("troll", 6300, 4, 520, 0.25),
    ...does("giant", [10_010, { to: -OUT, lasts: 2300, rolls: -3 }]),
    { at: 10_020, who: "giant", shakes: 0.5, puff: "step" },
  ],
};

// One of the two knows how to be quiet
const hush: SkitDef = {
  id: "hush",
  lasts: 15_200,
  still: 7300,
  cast: {
    asleep: { thing: "dragon-asleep", at: 0, high: 9, later: true },
    restless: { thing: "dragon-restless", at: 0, later: true },
    waking: { thing: "dragon-waking", at: 0, later: true },
    elf: unit("darkelves.knifer", -OUT, { near: 0.9 }),
    orc: unit("orcs.brawler", -OUT, { near: 0.9 }),
  },
  cues: [
    // As a cat does, wherever it likes
    ...drops("asleep", 100),
    ...does(
      "elf",
      [300, walk(-1.7, 2300)],
      [2700, { face: "right", says: "!", lasts: 500 }],
      [3300, walk(1.6, 3000)],
      [6500, { face: "left", says: "…", lasts: 700 }],
      [7900, { face: "left", says: "!!", lasts: 600 }],
      [10_300, { says: "?!", lasts: 500 }],
      [10_900, run(OUT, 1500)],
    ),
    ...does(
      "orc",
      [1700, walk(-1.8, 2400)],
      [4300, { face: "right", says: "♪", lasts: 700 }],
      [5200, walk(-0.8, 900)],
      [6300, { face: "right", says: "♪", hop: 0.5, lasts: 450 }],
      [7900, { says: "?", lasts: 600 }],
      [8600, walk(1, 1100)],
      // They have made it. That has to be celebrated
      [9750, { face: "front", ...cheers, says: "♥", lasts: 900 }],
      [10_800, { ...falls, lasts: 800, says: "★ ★" }],
      [12_900, { ...getsUp, lasts: 600 }],
      [13_550, run(OUT, 1500)],
    ),
    { at: 6750, who: "orc", shakes: 0.2, puff: "step" },
    ...becomes(6800, "asleep", "restless"),
    ...becomes(10_150, "restless", "waking"),
    { at: 10_700, who: "waking", shakes: 0.9, puff: "burst" },
    ...becomes(12_300, "waking", "asleep"),
    { at: 12_320, who: "asleep", puff: cloud(4) },
    // Too loud here
    { at: 13_900, who: "asleep", high: 9, lasts: 1000, puff: "step" },
    { at: 14_920, who: "asleep", leaves: true },
  ],
};

export const winterSkits: readonly SkitDef[] = [rolling, hush];
