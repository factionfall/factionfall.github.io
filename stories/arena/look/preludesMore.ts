// More of what happens before the armies come, see preludes.ts: four with things that stand on a board now and then.
import type { PreludeDef } from "../../../src/story/skit.ts";
import { becomes, cheers, cloud, does, falls, getsUp, OUT, run, unit, walk } from "./skitCues.ts";
import { circusPreludes } from "./skitsCircus.ts";
import { drowsyPreludes } from "./skitsDrowsy.ts";
import { outingPreludes } from "./skitsOuting.ts";
import { slapstickPreludes } from "./skitsSlapstick.ts";
import { toyPreludes } from "./skitsToys.ts";

// Three minutes, not one second more
const softBoiled: PreludeDef = {
  id: "soft-boiled",
  lasts: 9600,
  arrives: 5000,
  still: 2900,
  cast: {
    dwarf: unit("dwarves.runesmith", -1.4, { face: "right" }),
    glass: { thing: "hourglass", at: 0 },
    turned: { thing: "hourglass-turned", at: 0, later: true },
  },
  cues: [
    ...does(
      "dwarf",
      [600, { says: "…", lasts: 900 }],
      [1900, { face: "front", says: "…", lasts: 700 }],
      // It has run through
      [2700, { face: "right", ...cheers, says: "!", lasts: 900 }],
      [3800, { clip: "Unarmed_Melee_Attack_Punch_A", lasts: 700 }],
      [4700, { face: "front", says: "…", lasts: 800 }],
      [5700, { face: "left", says: "?", hop: 0.4, lasts: 400 }],
      [6300, { face: "right", says: "!!", lasts: 500 }],
      // Not without it, and hopefully nobody has eaten the egg
      [6900, run(OUT, 2200)],
    ),
    ...becomes(4100, "glass", "turned"),
    { at: 4100, who: "turned", hop: 0.4, lasts: 350 },
    { at: 7150, who: "turned", to: OUT, lasts: 1900, high: 0.7 },
  ],
};

// It said "do not open"
const nosy: PreludeDef = {
  id: "nosy",
  lasts: 9400,
  arrives: 5200,
  still: 3500,
  cast: {
    witch: unit("darkelves.witch", -OUT),
    pot: { thing: "smoke-pot", at: 0.4 },
  },
  cues: [
    ...does(
      "witch",
      [200, walk(-0.9, 2000)],
      [2300, { says: "?", lasts: 700 }],
      [3000, { clip: "Unarmed_Melee_Attack_Punch_A", lasts: 600 }],
      [3450, { ...falls, lasts: 500, puff: cloud(9) }],
      [4700, { ...getsUp, lasts: 600, face: "front" }],
      [5300, { says: "#!", lasts: 800, puff: cloud(4) }],
      [6200, { face: "left", says: "…", lasts: 600, puff: cloud(3) }],
      [6900, { ...walk(-OUT, 2300), puff: cloud(3) }],
    ),
    ...does("pot", [3300, { shakes: 0.3, puff: cloud(16) }], [3400, { leaves: true, puff: "break" }]),
  ],
};

// He has the honour to go first, and nobody told the others
const standardBearer: PreludeDef = {
  id: "standard-bearer",
  lasts: 9300,
  arrives: 5600,
  still: 2700,
  cast: {
    guard: unit("humans.guard", -OUT),
    flag: { thing: "war-banner", at: -8.3, near: -0.3 },
    orc: unit("orcs.brawler", OUT, { near: -0.3 }),
  },
  cues: [
    ...does("flag", [200, { to: 0.5, lasts: 1900 }], [2100, { hop: 0.3, lasts: 250, puff: "step" }]),
    ...does(
      "guard",
      [200, walk(-0.2, 1900)],
      [2400, { face: "front", ...cheers, lasts: 1000 }],
      // With his back to it
      [3500, { face: "left", says: "♪", lasts: 1500 }],
      [6100, { face: "right", says: "?", lasts: 600 }],
      [6800, { says: "!!!", hop: 0.7, lasts: 380 }],
      [7250, run(OUT, 1900)],
    ),
    ...does("orc", [3300, walk(1.3, 1500)], [4950, { says: "♥", lasts: 500 }], [5500, run(OUT, 1500)]),
    { at: 5500, who: "flag", to: OUT, lasts: 1500, high: 0.4 },
  ],
};

// Uphill it was hard work, downhill it is another kind
const roller: PreludeDef = {
  id: "roller",
  lasts: 8300,
  arrives: 5300,
  still: 5200,
  cast: {
    bones: unit("necromancers.boneguard", -4.4, { face: "right" }),
    rock: { thing: "boulder", at: -3.3 },
  },
  cues: [
    ...does(
      "bones",
      [200, walk(0.4, 3200)],
      [3500, { face: "front", says: "…", lasts: 900 }],
      [4500, { face: "right", says: "?", lasts: 400 }],
      [4900, { says: "!", hop: 0.6, face: "left", lasts: 300 }],
      [5200, run(-OUT, 2400)],
    ),
    ...does(
      "rock",
      [200, { to: 1.5, lasts: 3200 }],
      [200, { rolls: 1, lasts: 3200 }],
      // Until somebody lets go
      [4900, { to: -OUT, lasts: 3000 }],
      [4900, { rolls: -3, lasts: 3000 }],
      [5400, { shakes: 0.3 }],
    ),
  ],
};

// Nobody is near? Somebody always is the nearest
const nobodyThere: PreludeDef = {
  id: "nobody-there",
  lasts: 9800,
  arrives: 6300,
  still: 5400,
  cast: {
    witch: unit("darkelves.weaver", -OUT),
    doll: { thing: "voodoo-doll", at: 0 },
    troll: unit("orcs.troll", OUT, { near: -0.4 }),
  },
  cues: [
    ...does(
      "witch",
      [200, walk(-1.1, 2000)],
      [2350, { clip: "Unarmed_Melee_Attack_Punch_A", lasts: 600 }],
      [3000, { face: "left", says: "?", lasts: 600 }],
      [3650, { face: "right", clip: "Unarmed_Melee_Attack_Punch_A", lasts: 600 }],
      [4300, { face: "front", says: "…", lasts: 700 }],
      [5250, { face: "right", says: "!", hop: 0.5, lasts: 400 }],
      [5900, run(-OUT, 2200)],
    ),
    ...does(
      "troll",
      [4000, { ...run(1.6, 1300), says: "#!" }],
      [5350, { says: "#!", clip: "Cheer", lasts: 700, shakes: 0.4 }],
      [6100, run(-OUT, 2900)],
    ),
    ...[2600, 3900].map((at) => ({ at, who: "doll", hop: 0.25, lasts: 260 })),
    // That is evidence
    { at: 6540, who: "doll", to: -OUT, lasts: 2460, high: 0.8 },
  ],
};

// It has been won so often that it would rather not be any more
const shyPole: PreludeDef = {
  id: "shy-pole",
  lasts: 9600,
  arrives: 5800,
  still: 4100,
  cast: {
    imp: unit("demons.imp", -OUT),
    pole: { thing: "totem", at: 0.2 },
  },
  cues: [
    ...does(
      "imp",
      [200, walk(-0.9, 2000)],
      [2300, { clip: "Unarmed_Melee_Attack_Punch_A", lasts: 600 }],
      [3300, { says: "?", lasts: 600 }],
      [3950, walk(0.4, 800)],
      [4850, { clip: "Unarmed_Melee_Attack_Punch_A", lasts: 500 }],
      [5600, { says: "!", hop: 0.4, lasts: 350 }],
      [6100, run(OUT, 2400)],
    ),
    ...does(
      "pole",
      [2550, { to: 1.5, hop: 0.6, lasts: 420 }],
      [2980, { shakes: 0.3, puff: "step" }],
      [5050, { to: 3, hop: 0.7, lasts: 420 }],
      [5500, { to: 5, hop: 0.7, lasts: 450 }],
      [5980, { to: 7, hop: 0.7, lasts: 450 }],
      [6460, { to: OUT, hop: 0.7, lasts: 450 }],
    ),
  ],
};

// Cold fingers, and nobody has a fire. Nobody?
const campFire: PreludeDef = {
  id: "camp-fire",
  lasts: 10_400,
  arrives: 6800,
  still: 5200,
  cast: {
    asleep: { thing: "dragon-asleep", at: 0.5 },
    waking: { thing: "dragon-waking", at: 0.5, later: true },
    dwarf: unit("dwarves.axeman", -OUT),
  },
  cues: [
    ...does(
      "dwarf",
      [200, walk(-0.9, 2100)],
      [2450, { face: "front", says: "…", lasts: 700 }],
      [3300, { face: "right", clip: "Unarmed_Melee_Attack_Punch_A", lasts: 600 }],
      [4850, { hop: 0.5, says: "!", lasts: 400 }],
      // Just right
      [5350, { face: "front", ...cheers, says: "♥", lasts: 900 }],
      [6500, { face: "left", says: "?", lasts: 400 }],
      [7000, run(-OUT, 2200)],
    ),
    ...becomes(3700, "asleep", "waking"),
    { at: 4700, who: "waking", shakes: 0.6, puff: "burst" },
    ...becomes(6300, "waking", "asleep"),
    // It would rather sleep where nobody is cold
    { at: 7800, who: "asleep", high: 9, lasts: 1000, puff: "step" },
    { at: 8820, who: "asleep", leaves: true },
  ],
};

// A mountain is a long way down
const downhill: PreludeDef = {
  id: "downhill",
  lasts: 9800,
  arrives: 5900,
  still: 3700,
  cast: {
    ball: { thing: "snowball-giant", at: -OUT },
    orc: unit("orcs.basher", 0, { later: true }),
  },
  cues: [
    ...does("ball", [300, { to: 0, lasts: 2300, rolls: 3 }], [2700, { hop: 0.2, lasts: 260 }]),
    { at: 3100, who: "ball", hop: 0.25, lasts: 260 },
    { at: 3500, who: "ball", shakes: 0.5, puff: cloud(12) },
    { at: 3520, who: "ball", leaves: true },
    ...does(
      "orc",
      [3520, { enters: true, ...falls, lasts: 100, says: "★ ★" }],
      [5000, { ...getsUp, lasts: 700 }],
      [5800, { face: "left", says: "#!", lasts: 600 }],
      [6500, { ...cheers, says: "♥", lasts: 700 }],
      // Once more
      [7300, run(-OUT, 2200)],
    ),
  ],
};

export const morePreludes: readonly PreludeDef[] = [
  softBoiled,
  nosy,
  standardBearer,
  roller,
  nobodyThere,
  shyPole,
  campFire,
  downhill,
  ...circusPreludes,
  ...toyPreludes,
  ...slapstickPreludes,
  ...drowsyPreludes,
  ...outingPreludes,
];
