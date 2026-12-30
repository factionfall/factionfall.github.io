// More of what happens before the armies come, see preludes.ts: four with things that stand on a board now and then.
import type { PuffDef } from "../../../src/story/effect.ts";
import type { PreludeDef } from "../../../src/story/skit.ts";
import { becomes, cheers, does, falls, getsUp, OUT, run, unit, walk } from "./skitCues.ts";

/** Out of a pot, or out of whoever stood beside it. */
const cloud = (many: number): readonly PuffDef[] => [
  { many, colours: ["#d4d6dc", "#8c9098"], size: [0.5, 1.4], lasts: 1300, thick: 60, out: 0.8, up: 0.8 },
];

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

export const morePreludes: readonly PreludeDef[] = [softBoiled, nosy, standardBearer, roller];
