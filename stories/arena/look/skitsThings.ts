// Scenes on the title screen about things that stand on the boards. Look at them as pictures: `npm run skits -- potato trade`.
import type { SkitCue, SkitDef } from "../../../src/story/skit.ts";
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

// Nobody wants to have it
const potato: SkitDef = {
  id: "potato",
  lasts: 12_300,
  still: 4500,
  cast: {
    bomb: { thing: "bomb", at: -1.1, high: 9, later: true },
    lit: { thing: "bomb-lit", at: -1.1, later: true },
    knight: unit("humans.swordsman.3", -OUT),
    orc: unit("orcs.brawler", OUT),
  },
  cues: [
    ...drops("bomb", 200),
    ...does(
      "knight",
      [400, walk(-2.1, 2400)],
      [2850, { face: "right", says: "?", lasts: 700 }],
      [3500, kick],
      [4950, { ...kick, says: "!" }],
      [6050, { ...kick, lasts: 400, says: "!!" }],
      [6900, { clip: "Block_Attack", lasts: 1500 }],
      [8500, { says: "…", lasts: 800 }],
      [9100, walk(-0.5, 1300)],
      [10_500, { says: "!!!", lasts: 500 }],
      [11_000, { to: -OUT, lasts: 900, rolls: -3, hop: 3, clip: "Hit_A" }],
    ),
    ...does(
      "orc",
      [900, walk(2.1, 2300)],
      [3300, { face: "left" }],
      [4250, { ...kick, says: "!" }],
      [5500, { ...kick, says: "!!" }],
      [6900, { clip: "Block_Attack", lasts: 1500 }],
      [8700, { says: "?", lasts: 800 }],
      [9500, walk(1.5, 800)],
      [10_500, { says: "!!!", lasts: 500 }],
      [11_001, { to: OUT, lasts: 900, rolls: 3, hop: 3, clip: "Hit_A" }],
    ),
    // Each time a little faster
    ...becomes(3750, "bomb", "lit"),
    ...does(
      "lit",
      [3760, { to: 1.1, lasts: 480, hop: 0.6 }],
      [4500, { to: -1.1, lasts: 440, hop: 0.7 }],
      [5180, { to: 1.1, lasts: 380, hop: 0.9 }],
      [5720, { to: -1.1, lasts: 320, hop: 1.1 }],
      [6260, { to: 0.5, lasts: 420, hop: 1.4 }],
    ),
    { at: 4000, who: "bomb", to: 0.5 },
    // Out. Or not?
    ...becomes(8300, "lit", "bomb"),
    ...becomes(10_400, "bomb", "lit"),
    { at: 10_950, who: "lit", shakes: 1, puff: "burst" },
    { at: 11_000, who: "lit", leaves: true },
  ],
};

/** Gone for a moment, and there again somewhere else. */
const blinks = (at: number, who: string, to: number, near?: number): SkitCue[] =>
  does(
    who,
    [at, { leaves: true }],
    [at + 40, { to, ...(near !== undefined && { near }) }],
    [at + 80, { enters: true, puff: "shield" }],
  );
/** Both at once, and nobody has seen how. */
const trades = (at: number, left: string, right: string): SkitCue[] => [
  ...blinks(at, left, -1.7),
  ...blinks(at, right, 1.7),
];
// The place of the other one is always better
const trade: SkitDef = {
  id: "trade",
  lasts: 14_400,
  still: 4300,
  cast: {
    stone: { thing: "swap-stone", at: 0, high: 9, later: true },
    witch: unit("darkelves.witch", -OUT),
    troll: unit("orcs.troll", OUT, { near: -0.7 }),
    imp: unit("demons.imp", OUT, { near: 0.5 }),
  },
  cues: [
    ...drops("stone", 200),
    ...does(
      "witch",
      [500, walk(-1.7, 2300)],
      [2900, { face: "right", clip: "Unarmed_Melee_Attack_Punch_A", lasts: 700 }],
      [3650, { face: "front", ...cheers, says: "♪", lasts: 900 }],
      [5500, { face: "right", says: "!", lasts: 500 }],
      [6000, { face: "right", clip: "Unarmed_Melee_Attack_Punch_A", lasts: 700 }],
      [8250, { ...falls, face: "right", lasts: 700, says: "★ ★" }],
      [12_100, { ...getsUp, lasts: 500 }],
      [12_700, run(-OUT, 1400)],
    ),
    ...does(
      "troll",
      [700, walk(1.7, 2200)],
      [2900, { face: "front", says: "♥", lasts: 700 }],
      [3700, { face: "right", says: "?", lasts: 800 }],
      [4600, { face: "right", clip: "Unarmed_Melee_Attack_Punch_A", lasts: 700 }],
      [5450, { face: "left", says: "!", lasts: 500 }],
      [6000, { face: "left", clip: "Unarmed_Melee_Attack_Punch_A", lasts: 700 }],
      [8250, { ...falls, face: "left", lasts: 700, says: "★ ★", shakes: 0.8, puff: "step" }],
      [12_400, { ...getsUp, lasts: 500 }],
      [12_950, run(OUT, 1400)],
    ),
    ...trades(3300, "troll", "witch"),
    ...trades(5050, "witch", "troll"),
    // Neither gives in
    ...[6500, 6900, 7250, 7550, 7800, 8000].flatMap((at, index) =>
      index % 2 === 0 ? trades(at, "troll", "witch") : trades(at, "witch", "troll"),
    ),
    ...does(
      "imp",
      [8300, walk(1.1, 1900)],
      [10_250, { face: "left", says: "?", lasts: 500 }],
      [10_700, { clip: "Unarmed_Melee_Attack_Punch_A", lasts: 700 }],
      [11_300, { face: "front", says: "?!", lasts: 900 }],
      [12_500, run(OUT, 1500)],
    ),
    // This time it is the stone
    ...blinks(11_050, "imp", 0),
    ...blinks(11_050, "stone", 1.1, 0.5),
    { at: 13_600, who: "stone", leaves: true, puff: "break" },
  ],
};

// Everything has its time
const slow: SkitDef = {
  id: "slow",
  lasts: 14_800,
  still: 7600,
  cast: {
    glass: { thing: "hourglass", at: 0.8, high: 9, later: true },
    turned: { thing: "hourglass-turned", at: 0.8, later: true },
    elf: unit("darkelves.knifer", -OUT, { near: 0.5 }),
    troll: unit("orcs.troll", OUT, { near: -0.4 }),
  },
  cues: [
    ...drops("glass", 200),
    ...does(
      "elf",
      [600, run(-1, 1200)],
      [1900, { face: "right", says: "♪", lasts: 900 }],
      [2700, run(3.6, 800)],
      [3500, run(-1.6, 800)],
      [4350, { face: "right", ...cheers, hop: 0.5, lasts: 700, says: "♪" }],
      // As through honey
      [5500, { to: 0, lasts: 5000, clip: "Running_A", rounds: 2 }],
      [6600, { says: "…", lasts: 1700 }],
      [10_600, { says: "!", lasts: 500, face: "left" }],
      [11_200, run(-OUT, 1100)],
    ),
    ...does(
      "troll",
      [400, walk(2.2, 4300)],
      [4750, { face: "left", clip: "Unarmed_Melee_Attack_Punch_A", lasts: 700 }],
      [5600, { to: -3.4, lasts: 700, clip: "Running_A", rounds: 3 }],
      [6350, { to: 3, lasts: 700, clip: "Running_A", rounds: 3 }],
      [7100, { to: -2.6, lasts: 650, clip: "Running_A", rounds: 3 }],
      [7800, { face: "front", ...cheers, says: "♪", hop: 0.6, lasts: 800 }],
      [8700, { to: 2.4, lasts: 600, clip: "Running_A", rounds: 3 }],
      // Too much of a good thing
      [9350, { face: "left", clip: "Unarmed_Melee_Attack_Punch_A", lasts: 700 }],
      [10_300, { face: "right", says: "…", lasts: 900 }],
      [11_000, walk(OUT, 3500)],
    ),
    ...stamps("troll", 1000, 5, 800, 0.35),
    ...becomes(5100, "glass", "turned"),
    ...becomes(9750, "turned", "glass"),
    { at: 5110, who: "turned", hop: 0.6, lasts: 300, puff: "shield" },
    { at: 9760, who: "glass", hop: 0.6, lasts: 300, puff: "shield" },
    { at: 14_100, who: "glass", leaves: true, puff: "break" },
  ],
};

// A trick that he can do, and one that he cannot
const vanish: SkitDef = {
  id: "vanish",
  lasts: 14_200,
  still: 4350,
  cast: {
    pot: { thing: "smoke-pot", at: 1.2, near: 0.5, high: 9, later: true },
    second: { thing: "smoke-pot", at: -1.2, near: 0.5, high: 9, later: true },
    mage: unit("humans.archmage", -OUT),
    imp: unit("demons.imp", OUT),
  },
  cues: [
    ...does(
      "mage",
      [0, walk(-1.2, 2500)],
      [2600, { face: "front", says: "♪", lasts: 900 }],
      [3400, { face: "right", clip: "Spellcast_Raise", lasts: 1100 }],
      [4900, { face: "front", ...cheers, lasts: 1000, says: "♥" }],
      [7500, { face: "right", says: "?!", lasts: 900 }],
      [8800, { says: "!", lasts: 500 }],
      [9050, { leaves: true }],
      // Up is a direction as well
      [11_000, { high: 9 }],
      [11_100, { enters: true, high: 0, lasts: 420, clip: "Hit_A" }],
      [11_520, { ...falls, lasts: 200, shakes: 0.9, puff: "step", says: "★ ★" }],
      [12_700, { ...getsUp, lasts: 400 }],
      [13_100, run(-OUT, 1000)],
    ),
    ...does(
      "imp",
      [500, walk(1.2, 2200)],
      [2700, { face: "front", says: "?", lasts: 600 }],
      [4200, { leaves: true }],
      [4300, { to: -OUT }],
      [5600, { enters: true, to: -3, lasts: 1300, clip: "Running_A" }],
      [7000, { face: "front", ...cheers, says: "♪", hop: 0.5, lasts: 800 }],
      // Now you
      [8000, { face: "right", clip: "Spellcast_Raise", lasts: 1000 }],
      [9700, { face: "front", ...cheers, hop: 0.6, lasts: 1000, says: "♥" }],
      [11_600, { face: "right", says: "!", lasts: 700 }],
      [12_300, run(-OUT, 1500)],
    ),
    ...drops("pot", 3000, 0.2),
    ...drops("second", 8000, 0.2),
    { at: 4100, who: "pot", puff: cloud(22) },
    { at: 4160, who: "pot", leaves: true },
    { at: 8950, who: "second", puff: cloud(22) },
    { at: 9010, who: "second", leaves: true },
  ],
};

export const thingSkits: readonly SkitDef[] = [potato, trade, slow, vanish];
