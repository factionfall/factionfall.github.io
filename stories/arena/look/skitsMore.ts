// The second half of the scenes on the title screen. Look at them as pictures: `npm run skits -- hiccups statues`.
import type { SkitCue, SkitDef } from "../../../src/story/skit.ts";
import { cheers, does, drops, falls, getsUp, OUT, type Rest, run, stamps, unit, walk } from "./skitCues.ts";

/** Stands quite still in the middle of a movement. */
const frozen = (clip: string, at: number, lasts: number): Rest => ({ clip, part: [at, at], lasts });

// It tastes of more
const hiccups: SkitDef = {
  id: "hiccups",
  lasts: 14_600,
  still: 5300,
  cast: {
    pot: { thing: "cauldron", at: 0, high: 9, later: true },
    cook: unit("orcs.brewer", OUT),
    troll: unit("orcs.troll", -OUT),
  },
  cues: [
    ...drops("pot", 200),
    ...does(
      "cook",
      [500, walk(1.5, 2500)],
      [3050, { face: "left", clip: "Spellcast_Raise", lasts: 1500, puff: "poison" }],
      [5000, { face: "front", ...cheers, lasts: 900 }],
      [8900, { face: "left", says: "?", lasts: 900 }],
      [10_300, { hop: 0.9, lasts: 400, says: "!", face: "left" }],
      [12_100, run(OUT, 1500)],
    ),
    ...does(
      "troll",
      [1200, walk(-1.7, 3000)],
      [4300, { face: "right", clip: "Unarmed_Melee_Attack_Punch_A", lasts: 900 }],
      [5300, { face: "front", says: "♥", lasts: 900 }],
      // Each one higher, the last one out of sight
      [6300, { hop: 0.4, lasts: 300, says: "!", puff: "poison" }],
      [7200, { hop: 1, lasts: 420, says: "!!", puff: "poison" }],
      [8100, { high: 9, lasts: 620, spins: 2, puff: "burst" }],
      [9700, { high: 0, lasts: 480 }],
      [10_180, { ...falls, lasts: 200, shakes: 1, puff: "step", says: "★ ★" }],
      [11_300, { ...getsUp, lasts: 500 }],
      // Once more, please
      [11_900, { says: "♥", face: "right", lasts: 1200 }],
      [12_300, walk(OUT + 1.5, 2300)],
    ),
    ...stamps("troll", 1700, 4, 600, 0.4),
    ...does("pot", [10_180, { hop: 0.7, lasts: 420 }], [12_300, { to: OUT + 3, lasts: 2300, hop: 0.2 }]),
  ],
};

// Do not touch
const echo: SkitDef = {
  id: "echo",
  lasts: 14_200,
  still: 6000,
  cast: {
    gong: { thing: "gong", at: 0, high: 9, later: true },
    knight: unit("humans.swordsman.3", -OUT),
    imp: unit("demons.imp", OUT),
    bones: unit("necromancers.skeleton", -OUT),
  },
  cues: [
    ...drops("gong", 200),
    ...does(
      "knight",
      [400, walk(-2.4, 2700)],
      [3200, { clip: "Lie_Idle", rounds: 12, face: "front" }],
      [3500, { says: "z z z", lasts: 2700 }],
      [6400, { to: -OUT, lasts: 900, rolls: -3, clip: "Lie_Idle", hop: 2.6 }],
    ),
    ...does(
      "imp",
      [1800, walk(1.4, 2800)],
      [4700, { face: "front", says: "…", lasts: 900 }],
      [5700, { face: "left", clip: "Unarmed_Melee_Attack_Punch_A", lasts: 900 }],
      [6401, { to: OUT, lasts: 900, rolls: 3, clip: "Cheer", face: "left", hop: 2.2 }],
    ),
    ...does(
      "gong",
      [6350, { hop: 0.5, lasts: 260, shakes: 1, puff: "push" }],
      [6750, { shakes: 0.6 }],
      [7150, { shakes: 0.3 }],
      // It is not over yet
      [10_700, { hop: 0.12, lasts: 160, shakes: 0.25 }],
      [12_900, { leaves: true, puff: "break" }],
    ),
    ...does(
      "bones",
      [7600, walk(-1.1, 2400)],
      [10_050, { face: "right", says: "?", lasts: 600 }],
      [10_750, { ...falls, puff: "break", says: "!", lasts: 700 }],
      [11_900, { ...getsUp, lasts: 260 }],
      [12_250, run(-OUT, 1400)],
    ),
  ],
};

const chop: Rest = { clip: "1H_Melee_Attack_Chop", lasts: 800 };
const parry: Rest = { clip: "Block_Attack", lasts: 700, puff: "block" };
// Whoever heals them has only himself to blame
const duel: SkitDef = {
  id: "duel",
  lasts: 15_400,
  still: 3500,
  cast: {
    red: unit("orcs.berserker", OUT),
    blue: unit("humans.swordsman.3", -OUT),
    priest: unit("humans.priest.2", OUT, { near: -0.7 }),
  },
  cues: [
    ...does(
      "blue",
      [0, walk(-1, 2500)],
      [2600, { face: "right", ...chop }],
      [3900, parry],
      [4900, { ...chop, says: "!" }],
      [5350, { ...falls, lasts: 700, shakes: 0.4 }],
      [8800, { ...getsUp, lasts: 500 }],
      [9500, { face: "right", says: "!!", lasts: 700 }],
      [10_200, chop],
      [12_000, { to: -OUT, lasts: 800, rolls: -2, hop: 2.4, clip: "Hit_A" }],
    ),
    ...does(
      "red",
      [0, walk(1, 2500)],
      [2950, { face: "left", ...parry }],
      [3600, chop],
      [4900, { ...chop, says: "!" }],
      [5350, { ...falls, lasts: 700, puff: "step" }],
      [8800, { ...getsUp, lasts: 500 }],
      [9500, { face: "left", says: "!!", lasts: 700 }],
      [10_200, chop],
      [12_001, { to: OUT, lasts: 800, rolls: 2, hop: 2.4, clip: "Hit_A", face: "left" }],
    ),
    ...does(
      "priest",
      [5400, walk(0, 2500)],
      [7900, { face: "front", clip: "Spellcast_Raise", puff: "cast", lasts: 1000 }],
      [9000, { says: "♥", lasts: 900 }],
      // Between the two of them
      [10_600, { hop: 1.2, lasts: 500, says: "!", near: 0 }],
      [11_300, { says: "…", lasts: 600 }],
      [11_850, { clip: "2H_Melee_Attack_Spin", lasts: 800, shakes: 0.7, puff: "swing" }],
      [13_000, { face: "front", ...cheers, lasts: 800 }],
      [13_800, run(OUT, 1500)],
    ),
    { at: 8700, who: "blue", puff: "heal" },
    { at: 8700, who: "red", puff: "heal" },
  ],
};

const BARS = Array.from({ length: 10 }, (_, index) => {
  const [x, z] = [Math.cos((index * Math.PI) / 5) * 0.85, Math.sin((index * Math.PI) / 5) * 0.85];
  return {
    ...{ shape: "limb" as const, bone: "", paint: "#98a4aa" as const },
    ...{ from: [x, 0.1, z] as const, to: [x, 2.5, z] as const, width: [0.05, 0.05] as const },
  };
});
/** With room for somebody. The one of the battles has already somebody in it. */
const CAGE = {
  extra: [
    ...[0.06, 2.5].map((up) => ({
      ...{ shape: "tube" as const, bone: "", paint: "#5a3a2c" as const },
      ...{ from: [0, up - 0.06, 0] as const, to: [0, up + 0.06, 0] as const, width: [0.93, 0.93] as const },
    })),
    ...BARS,
    {
      shape: "ball" as const,
      bone: "",
      paint: "#e0a83a" as const,
      at: [0, 2.66, 0],
      size: [0.18, 0.18, 0.18],
    },
  ],
} as const;

// One good turn
const cage: SkitDef = {
  id: "cage",
  lasts: 13_800,
  still: 9300,
  cast: {
    cage: { thing: CAGE, at: 1.2, high: 9, later: true },
    orc: unit("orcs.brawler", 1.2, { high: 9, later: true }),
    knight: unit("humans.champion", -OUT),
  },
  cues: [
    ...drops("cage", 200),
    ...does(
      "orc",
      [200, { enters: true, high: 0, lasts: 420 }],
      [900, { says: "!!", lasts: 1100, clip: "Block_Attack", rounds: 2 }],
      [6000, { ...cheers, hop: 0.6, lasts: 900, says: "♥" }],
      [8700, { face: "left", says: "?", lasts: 900 }],
      [10_000, { face: "front", says: "…", lasts: 900 }],
      [11_100, walk(OUT, 2500)],
      [11_300, { says: "♪", lasts: 1600 }],
    ),
    ...does(
      "knight",
      [1300, run(-0.7, 2000)],
      [3350, { face: "right", says: "!", lasts: 700 }],
      [4100, { clip: "2H_Melee_Attack_Chop", lasts: 1000 }],
      [6200, { ...cheers, face: "front", rounds: 2 }],
      [8250, { says: "!?", lasts: 1100, clip: "Hit_A" }],
      [9900, { clip: "Block_Attack", rounds: 1, face: "right" }],
      // Takes it along
      [11_000, { to: -OUT, lasts: 2600, clip: "Walking_A" }],
    ),
    ...does(
      "cage",
      [4650, { high: 9, lasts: 700, puff: "strike", shakes: 0.4 }],
      [5500, { leaves: true }],
      [6000, { to: -0.7 }],
      [7800, { enters: true, high: 0, lasts: 420 }],
      [8220, { hop: 0.25, lasts: 240, shakes: 0.6, puff: "step" }],
      [11_000, { to: -OUT, lasts: 2600 }],
      ...[11_000, 11_520, 12_040, 12_560].map((at): [number, Rest] => [at, { hop: 0.22, lasts: 400 }]),
    ),
  ],
};

/** From the circus, with stars on it: a plain one would not be seen to roll. */
const BALL = {
  extra: [
    { shape: "ball", bone: "", paint: "#d8352b", at: [0, 0.68, 0], size: [0.68, 0.68, 0.68] },
    ...Array.from({ length: 6 }, (_, index) => {
      const [x, y] = [Math.cos((index * Math.PI) / 3) * 0.52, Math.sin((index * Math.PI) / 3) * 0.52];
      return [-0.36, 0.36].map((near) => ({
        ...{ shape: "ball" as const, bone: "", paint: "#ffe08a" as const },
        ...{ at: [x, 0.68 + y, near] as const, size: [0.16, 0.16, 0.16] as const },
      }));
    }).flat(),
  ],
} as const;

// The world is round
const cannonball: SkitDef = {
  id: "cannonball",
  lasts: 14_000,
  still: 5200,
  cast: {
    ballista: { thing: "ballista", at: 0.9, high: 9, later: true },
    dwarf: unit("dwarves.cannoneer", -OUT),
    goblin: unit("orcs.thrower", OUT, { size: 0.8 }),
  },
  cues: [
    ...drops("ballista", 200),
    ...does(
      "dwarf",
      [500, walk(-0.9, 2500)],
      [3100, { face: "right" }],
      [5300, { clip: "Unarmed_Melee_Attack_Kick" }],
      [6500, { says: "…", lasts: 1000 }],
      [7600, { face: "front", ...cheers, lasts: 900 }],
      [8650, { ...falls, to: 1.9, lasts: 380, hop: 0.7, clip: "Hit_A" }],
      [9040, { ...falls, lasts: 300, shakes: 0.8, puff: "step", says: "★ ★" }],
      [11_000, { ...getsUp, lasts: 400 }],
      [11_900, { says: "!!", face: "left", lasts: 700 }],
      [12_300, run(OUT, 1300)],
    ),
    ...does(
      "goblin",
      [1500, run(2.4, 1500)],
      [3100, { face: "left", says: "?", lasts: 800 }],
      [4000, { to: 0.9, high: 0.95, hop: 0.7, lasts: 450 }],
      [4500, { face: "right", says: "♪", lasts: 900 }],
      [5750, { to: OUT + 2, high: 2.4, lasts: 560, rolls: 1.5, clip: "Cheer", puff: "shoot" }],
      // Out here nobody sees how
      [6400, { leaves: true }],
      [7000, { to: -OUT - 2, high: 2.4 }],
      [8100, { enters: true, to: -0.9, high: 0.8, lasts: 560, rolls: 1.5, clip: "Cheer", face: "right" }],
      [8660, { high: 0, lasts: 200, clip: "Cheer", puff: "impact" }],
      [9300, { face: "front", ...cheers, hop: 0.5, lasts: 900, says: "♥" }],
      // Again!
      [10_500, { to: 0.9, high: 0.95, hop: 0.7, lasts: 500 }],
      [11_100, { face: "right", says: "!", lasts: 1000 }],
      [12_300, { to: OUT, high: 0, lasts: 1500, clip: "Running_A" }],
    ),
    ...does(
      "ballista",
      [5700, { hop: 0.2, lasts: 200, shakes: 0.5 }],
      [13_000, { leaves: true, puff: "break" }],
    ),
  ],
};

/** As soon as she looks, nobody has moved. */
const sneaks = (who: string, first: number, second: number, clip: string, at: number): SkitCue[] =>
  does(
    who,
    [2300, walk(first, 1900)],
    [4260, { ...frozen(clip, at, 1550), face: "right" }],
    [5850, walk(second, 1050)],
    [6960, { ...frozen(clip, at * 0.8, 2100), face: "right" }],
  );
const statues: SkitDef = {
  id: "statues",
  lasts: 13_800,
  still: 4900,
  cast: {
    witch: unit("darkelves.witch", OUT),
    troll: unit("orcs.troll", -OUT, { near: -0.6 }),
    bones: unit("necromancers.skeleton", -OUT, { near: 0.6 }),
    dwarf: unit("dwarves.axeman", -OUT, { near: 0.2, size: 0.8 }),
  },
  cues: [
    ...does(
      "witch",
      [0, walk(3.4, 2000)],
      [2050, { face: "right", says: "♪", lasts: 1500 }],
      [4300, { face: "left", says: "?", lasts: 1000 }],
      [5800, { face: "right" }],
      [7000, { face: "left", says: "?!", lasts: 900 }],
      [8200, { says: "…", lasts: 700 }],
      [9000, { face: "right" }],
      [10_150, { hop: 1.4, lasts: 520, says: "!!!", clip: "Hit_A" }],
      [11_300, run(-OUT, 2300)],
    ),
    ...sneaks("troll", -1.4, 0.4, "Cheer", 0.45),
    ...sneaks("bones", -4, -2.3, "Unarmed_Melee_Attack_Kick", 0.5),
    ...sneaks("dwarf", -2.8, -1, "2H_Melee_Attack_Spin", 0.5),
    ...does(
      "troll",
      [9150, walk(2, 700)],
      [9900, { clip: "Unarmed_Melee_Attack_Punch_A", lasts: 600, face: "right" }],
      [10_600, { ...cheers, lasts: 500, hop: 0.3, shakes: 0.5 }],
      [11_100, run(-OUT, 1900)],
    ),
    // The one leg was too much
    ...does(
      "bones",
      [7800, { ...falls, lasts: 600, shakes: 0.3, puff: "break" }],
      [10_300, { ...getsUp, lasts: 260 }],
      [10_700, run(-OUT, 1400)],
    ),
    ...does("dwarf", [10_200, { ...cheers, face: "front", hop: 0.4, lasts: 700 }], [10_950, run(-OUT, 1700)]),
  ],
};

// Whoever is on top does not steer
const ball: SkitDef = {
  id: "ball",
  lasts: 12_400,
  still: 2300,
  cast: {
    ball: { thing: BALL, at: -OUT },
    imp: unit("demons.imp", -OUT, { high: 1.36 }),
    guard: unit("orcs.basher", OUT),
  },
  cues: [
    ...does(
      "ball",
      [0, { to: 0, lasts: 4000, rolls: 2.1 }],
      [4000, { to: -1.6, lasts: 1100, rolls: -0.37 }],
      [5100, { to: OUT + 1, lasts: 2400, rolls: 2.5 }],
      // With somebody else on it
      [7700, { to: -OUT - 1, lasts: 4000, rolls: -4.7 }],
    ),
    ...does(
      "imp",
      [0, { to: 0, lasts: 4000 }],
      [1500, { says: "♪", lasts: 1400 }],
      [4000, { to: -1.6, lasts: 1100, face: "right", clip: "Walking_A", says: "!" }],
      [5100, { to: OUT + 1, lasts: 2400, clip: "Running_A", says: "!!" }],
      [7500, { high: 0, lasts: 200 }],
      [8200, { to: -OUT, lasts: 3900, clip: "Running_A", says: "!!!" }],
    ),
    ...does(
      "guard",
      [2600, walk(3.2, 2200)],
      [4900, { face: "left", says: "?", lasts: 800 }],
      [5750, { ...run(OUT + 1, 1500), says: "!!" }],
      [7500, { high: 1.36, lasts: 200 }],
      [7700, { to: -OUT - 1, lasts: 4000, clip: "Running_A", face: "right" }],
      [8900, { says: "!?", lasts: 1500 }],
    ),
  ],
};

export const moreSkits: readonly SkitDef[] = [hiccups, echo, duel, cage, cannonball, statues, ball];
