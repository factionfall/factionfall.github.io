// What the figures of the Arena play on the title screen: short jokes without words. Look at them as pictures:
// `npm run skits`. Half a stage is seen on phones up to about 5, whoever waits outside stands at 9.
import type { ActorDef, SkitCue, SkitDef, SkitsLook } from "../../../src/story/skit.ts";

type Rest = Omit<SkitCue, "at" | "who">;
const OUT = 9;

const unit = (id: string, at: number, more: Partial<ActorDef> = {}): ActorDef => ({
  ...{ unit: id, faction: id.slice(0, id.indexOf(".")), at },
  ...more,
});
/** Cues of one figure, by their time. */
const does = (who: string, ...cues: readonly (readonly [number, Rest])[]): SkitCue[] =>
  cues.map(([at, rest]) => ({ at, who, ...rest }));
const run = (to: number, lasts: number): Rest => ({ to, lasts, clip: "Running_A" });
const walk = (to: number, lasts: number): Rest => ({ to, lasts });
/** Heavy feet. */
const stamps = (who: string, from: number, times: number, every: number, shakes: number): SkitCue[] =>
  Array.from({ length: times }, (_, index) => ({ at: from + index * every, who, shakes, puff: "step" }));
/** Out of the sky, with a little jump at the end. */
const drops = (who: string, at: number, shakes = 0.3): SkitCue[] =>
  does(
    who,
    [at, { enters: true, high: 0, lasts: 420 }],
    [at + 420, { hop: 0.35, lasts: 260, shakes, puff: "step" }],
  );
const falls: Rest = { clip: "Death_A", stays: true };
const getsUp: Rest = { clip: "Death_A", part: [1, 0] };
const cheers: Rest = { clip: "Cheer" };

// Whoever hunts is hunted next, and the smallest one is the last
const chase: SkitDef = {
  id: "chase",
  lasts: 11_400,
  still: 1500,
  cast: {
    bones: unit("necromancers.skeleton", OUT),
    knight: unit("humans.swordsman.3", OUT),
    troll: unit("orcs.troll", -OUT),
    dwarf: unit("dwarves.hammerer", OUT, { size: 0.72 }),
  },
  cues: [
    ...does("bones", [0, run(-OUT, 2600)], [1100, { says: "!", lasts: 900 }]),
    ...does("knight", [450, run(-OUT, 2600)], [3700, run(OUT, 2400)], [4500, { says: "!!", lasts: 1000 }]),
    ...does("troll", [4250, run(OUT, 2800)], [7800, run(-OUT, 2500)], [8500, { says: "!!!", lasts: 1000 }]),
    ...stamps("troll", 4600, 5, 460, 0.55),
    ...stamps("troll", 8050, 5, 420, 0.7),
    ...does("dwarf", [8450, run(-OUT, 2600)]),
  ],
};

const keg: SkitDef = {
  id: "keg",
  lasts: 13_500,
  still: 3900,
  cast: {
    dwarf: unit("dwarves.bombardier", -OUT),
    keg: { thing: "barrel", at: 1.7, high: 9, later: true },
  },
  cues: [
    ...drops("keg", 300),
    ...does(
      "dwarf",
      [900, walk(-0.05, 3000)],
      [3950, { face: "right", says: "?", lasts: 900 }],
      [4900, { clip: "Unarmed_Melee_Attack_Kick" }],
      [5900, { clip: "Unarmed_Melee_Attack_Kick" }],
      [6900, { face: "front", says: "…", lasts: 1000 }],
      // Up and over, and down again on his back
      [8300, { ...falls, hop: 3.2, lasts: 900 }],
      [8301, { to: -2.3, lasts: 900, clip: "Death_A", stays: true, face: "right" }],
      [8302, { rolls: -2, lasts: 880 }],
      [9200, { shakes: 0.5, puff: "step", says: "★ ★", lasts: 1000 }],
      [10_200, { ...getsUp, face: "front" }],
      [11_000, { ...cheers, hop: 0.5, lasts: 1200 }],
      [12_200, run(-OUT, 1200)],
    ),
    ...does(
      "keg",
      [5250, { hop: 0.15, lasts: 200 }],
      [6250, { hop: 0.25, lasts: 220 }],
      [7100, { hop: 0.2, lasts: 160 }],
      [7400, { hop: 0.3, lasts: 160 }],
      [7650, { hop: 0.4, lasts: 160 }],
      [7850, { size: 1.35, lasts: 420 }],
      [8280, { leaves: true, shakes: 1, puff: "burst" }],
    ),
  ],
};

// Well meant
const cure: SkitDef = {
  id: "cure",
  lasts: 12_800,
  still: 7300,
  cast: {
    bones: unit("necromancers.skeleton", -OUT),
    priest: unit("humans.priest.2", OUT),
  },
  cues: [
    ...does(
      "bones",
      [0, walk(-1, 3400)],
      [3400, { ...falls, shakes: 0.25, puff: "break", says: "!", lasts: 800 }],
      [7500, { ...getsUp, lasts: 260 }],
      [7650, { hop: 1.6, lasts: 600, says: "!!", spins: 1 }],
      [8250, run(-OUT, 1500)],
    ),
    ...does(
      "priest",
      [3000, walk(1.6, 2700)],
      [5700, { face: "left", says: "?", lasts: 800 }],
      [6500, { clip: "Spellcast_Raise", puff: "cast" }],
      [8900, { face: "front", ...cheers, hop: 0.3, lasts: 1000, says: "♥" }],
      [10_000, walk(OUT, 2700)],
    ),
    { at: 7400, who: "bones", puff: "heal" },
  ],
};

const shrunk: SkitDef = {
  id: "shrunk",
  lasts: 13_600,
  still: 6900,
  cast: {
    witch: unit("darkelves.witch.3", -OUT),
    troll: unit("orcs.troll.3", OUT),
  },
  cues: [
    ...does(
      "witch",
      [0, walk(-1.9, 2800)],
      [2900, { face: "right" }],
      [4000, { clip: "Spellcast_Shoot", puff: "cast", face: "right" }],
      [6000, { ...cheers, face: "front", rounds: 2 }],
      [9500, { clip: "Hit_A", hop: 0.9, lasts: 500, says: "!", face: "right" }],
      [10_200, run(-OUT, 1700)],
    ),
    ...does(
      "troll",
      [600, walk(1.7, 3200)],
      [4450, { puff: "impact" }],
      [4500, { size: 0.32, lasts: 700, spins: 2 }],
      [5500, { face: "front", says: "?", lasts: 1200 }],
      [6900, { face: "left", says: "…", lasts: 900 }],
      [7900, run(-1.25, 1200)],
      [9200, { clip: "Unarmed_Melee_Attack_Kick", face: "left" }],
      [10_500, run(-OUT, 2300)],
    ),
    ...stamps("troll", 1100, 5, 540, 0.6),
  ],
};

// He takes the chest, and more than that
const thief: SkitDef = {
  id: "thief",
  lasts: 15_000,
  still: 5400,
  cast: {
    chest: { thing: "chest", at: 1.2, high: 9, later: true },
    dwarf: unit("dwarves.axeman", OUT),
    thief: unit("darkelves.assassin", -OUT),
  },
  cues: [
    ...drops("chest", 200),
    ...does(
      "dwarf",
      [500, walk(2.6, 2300)],
      [2850, { clip: "Cheer", face: "front", lasts: 900, says: "♥" }],
      // Up on the chest, and asleep at once
      [3800, { to: 1.2, lasts: 420, clip: "Running_A" }],
      [3801, { hop: 0.7, lasts: 420 }],
      [3802, { high: 0.82, lasts: 420 }],
      [4230, { clip: "Lie_Idle", rounds: 12, face: "front" }],
      [4500, { says: "z z z", lasts: 2300 }],
      [7200, { says: "?", lasts: 700, hop: 0.12 }],
      [8300, { says: "z z z", lasts: 6000 }],
      [11_000, { to: OUT + 1.2, lasts: 3600, clip: "Lie_Idle", rounds: 12, face: "front" }],
    ),
    ...does(
      "thief",
      [4400, walk(-1.6, 2700)],
      // As if he had always stood there
      [7200, { clip: "Cheer", part: [0.42, 0.42], lasts: 1300, face: "front" }],
      [8700, walk(0.05, 1400)],
      [10_200, { face: "right", clip: "Unarmed_Melee_Attack_Punch_A", lasts: 900 }],
      [11_000, walk(OUT + 0.05, 3600)],
    ),
    ...does("chest", [11_000, { to: OUT + 1.2, lasts: 3600 }]),
  ],
};

const beat = 520;
const dancer = (who: string, at: number, from: number, late = 0): SkitCue[] =>
  does(
    who,
    [0, walk(at, 2600)],
    [2700, { face: "front" }],
    ...[0, 1, 2, 3].map((bar): [number, Rest] => [
      3000 + late + bar * beat,
      { hop: 0.45, lasts: beat, face: bar % 2 === 0 ? "left" : "right", clip: "Cheer", part: [0.2, 0.5] },
    ]),
    [3000 + late + 4 * beat, { face: "front", spins: 1, hop: 0.8, lasts: 2 * beat }],
    [3000 + late + 6 * beat, { clip: "2H_Melee_Attack_Spin", lasts: 4 * beat }],
    [3000 + late + 10 * beat, { clip: "Cheer", stays: true, part: [0, 0.45], lasts: 700, hop: 0.6 }],
    [10_400, walk(from, 2700)],
  );
const dance: SkitDef = {
  id: "dance",
  lasts: 13_600,
  still: 4300,
  cast: {
    orc: unit("orcs.berserker.2", -OUT - 2.2),
    bones: unit("necromancers.skeleton", OUT),
    king: unit("humans.king", OUT + 2.2, { size: 0.78 }),
  },
  cues: [
    ...dancer("orc", -2.9, -OUT - 2.2),
    ...dancer("king", 2.9, OUT + 2.2),
    // Never quite in time, and once around too often
    ...dancer("bones", 0, OUT, 260).filter(({ at }) => at < 8400),
    ...does(
      "bones",
      [8000, { spins: 3, lasts: 700 }],
      [8700, { ...falls, shakes: 0.4, puff: "break", says: "★ ★", lasts: 1300 }],
      [11_700, getsUp],
      [12_400, run(OUT, 1100)],
    ),
    ...[3000, 4100, 5200, 6300, 7400].flatMap((at, index) =>
      does(index % 2 === 0 ? "orc" : "king", [at, { says: "♪", lasts: 900 }]),
    ),
    ...does("king", [8900, { says: "?", lasts: 1100, face: "left" }]),
    ...does("orc", [8900, { says: "…", lasts: 1100, face: "right" }]),
  ],
};

const APPLE = {
  extra: [
    { shape: "ball", bone: "", paint: "#d8352b", at: [0, 0.24, 0], size: [0.27, 0.25, 0.27] },
    {
      shape: "limb",
      bone: "",
      paint: "#5a3a2c",
      from: [0, 0.44, 0],
      to: [0.05, 0.64, 0],
      width: [0.03, 0.03],
    },
    { shape: "ball", bone: "", paint: "#6fae3a", at: [0.15, 0.58, 0], size: [0.13, 0.04, 0.07] },
  ],
} as const;
const BOLT = {
  extra: [
    { shape: "limb", bone: "", paint: "#a9793f", from: [-0.5, 0, 0], to: [0.5, 0, 0], width: [0.045, 0.045] },
    { shape: "limb", bone: "", paint: "#dfe7ec", from: [0.48, 0, 0], to: [0.72, 0, 0], width: [0.1, 0.01] },
  ],
} as const;

// Everybody misses once
const apple: SkitDef = {
  id: "apple",
  lasts: 13_600,
  still: 4700,
  cast: {
    imp: unit("demons.imp", OUT),
    apple: { thing: APPLE, at: OUT, high: 2.28 },
    archer: unit("humans.crossbow.2", -OUT),
    bolt: { thing: BOLT, at: -2.2, high: 1.35, later: true },
    guard: unit("orcs.basher", OUT, { near: -0.3 }),
  },
  cues: [
    ...does(
      "imp",
      [0, walk(2.3, 2700)],
      [2750, { face: "front" }],
      [5250, { clip: "Hit_A", lasts: 600 }],
      [9600, { face: "front", clip: "Cheer", part: [0, 0.5], lasts: 500, stays: true }],
      [10_300, { says: "♥", lasts: 1200, clip: "Unarmed_Idle", rounds: 2 }],
      [11_600, walk(OUT, 1900)],
    ),
    ...does(
      "apple",
      [0, { to: 2.3, lasts: 2700 }],
      // Said by whoever stands below it, but then it would be hidden
      [3300, { says: "…", lasts: 1200 }],
      [5250, { says: "!", lasts: 700 }],
      // Down into the hand, and gone
      [9700, { high: 1.4, lasts: 300 }],
      [9701, { near: 0.65, lasts: 300 }],
      [10_300, { size: 0.55, lasts: 120, puff: "break" }],
      [10_900, { leaves: true }],
    ),
    ...does(
      "archer",
      [200, walk(-3.1, 2600)],
      [2850, { face: "right" }],
      [4600, { clip: "2H_Ranged_Shoot" }],
      [6000, { face: "front", says: "?", lasts: 900 }],
      [7000, { face: "right", says: "!!", lasts: 900 }],
      [7500, run(-OUT, 1300)],
    ),
    ...does("bolt", [4920, { enters: true, to: OUT + 2, lasts: 560 }], [5500, { leaves: true }]),
    ...does("guard", [6600, run(-OUT, 2700)], [6900, { says: "!!!", lasts: 1600 }]),
    ...stamps("guard", 6900, 5, 460, 0.4),
  ],
};

// Whoever stamps like that must be dangerous
const steps: SkitDef = {
  id: "steps",
  lasts: 13_000,
  still: 3700,
  cast: {
    giant: unit("demons.behemoth", -OUT),
    imp: unit("dwarves.axeman", -OUT, { size: 0.62 }),
  },
  cues: [
    ...does(
      "giant",
      [0, walk(1.4, 4000)],
      [4500, { face: "left", says: "?", lasts: 900 }],
      [5900, { face: "right" }],
      [6400, walk(2.9, 1200)],
      [8900, { hop: 0.9, lasts: 500, says: "!!", face: "left" }],
      [9600, run(OUT, 1300)],
    ),
    ...stamps("giant", 500, 7, 520, 0.6),
    ...stamps("giant", 9750, 3, 330, 0.7),
    ...does(
      "imp",
      [900, walk(-1.3, 3300)],
      // It was not me
      [4500, { face: "front", says: "♪", lasts: 1200 }],
      [6500, walk(-0.2, 1200)],
      [8000, { hop: 1.1, lasts: 620, face: "right", clip: "Cheer", part: [0, 0.6] }],
      [8620, { shakes: 1, puff: "burst" }],
      [10_200, { ...cheers, face: "front", hop: 0.4, lasts: 1200 }],
      [11_300, walk(OUT, 1700)],
    ),
  ],
};

export const skits: SkitsLook = {
  ground: "grass",
  mood: "yard",
  skits: [chase, keg, cure, shrunk, thief, dance, apple, steps],
};
