// What battles throw into the air. Recipes are read as: so many, these colours one after the other, from this wide to that.
// Look at them: `npm run effects`.
import type { EffectDefs, EffectsLook, PuffDef, ShotDef } from "../../../src/story/effect.ts";
import type { Colour } from "../../../src/story/types.ts";
import { FORMS } from "../factions/ranks.ts";
import { asBefore } from "./fused.ts";

// What several of them are made of
const sparks: PuffDef = {
  ...{ many: 12, colours: ["#fff3c4", "#ffb347", "#c2541d"], size: [0.34, 0.12], lasts: 330, glows: true },
  ...{ from: [0.12, 1.35], out: 0.7, up: 0.5, along: 0.8, falls: 0.9 },
};
const dust: PuffDef = {
  ...{ many: 6, colours: ["#b8a888", "#8f8470"], size: [0.3, 0.8], lasts: 420, thick: 32 },
  ...{ from: [0.3, 0.1], out: 0.6, up: 0.3 },
};
const smoke: PuffDef = {
  ...{ many: 5, colours: ["#c9c4bb", "#77736e"], size: [0.5, 1.3], lasts: 420, thick: 45 },
  ...{ from: [0.1, 1.35], out: 0.2, up: 0.6, along: 1.1 },
};
// Foam that drifts the way the water flows
const foam: PuffDef[] = [
  {
    ...{ many: 7, colours: ["#ffffff", "#d4f0ff", "#8ccbe8"], size: [0.14, 0.3], lasts: 1500, thick: 55 },
    ...{ from: [0.75, 0.08], along: 1.5 },
  },
];
// What is still in a geyser, and what is about to come out of it
const bubbles: PuffDef[] = [
  {
    ...{ many: 12, colours: ["#ffffff", "#e8f6ff", "#c8dce8"], size: [0.4, 1.1], lasts: 1100, thick: 50 },
    ...{ from: [0.45, 0.1], out: 0.15, up: 1.3 },
  },
  {
    ...{ many: 8, colours: ["#ffffff", "#a8e4f4"], size: [0.2, 0.12], lasts: 480 },
    ...{ from: [0.4, 0.1], out: 0.4, up: 0.7, falls: 0.8 },
  },
];
const wisps: PuffDef[] = [
  {
    ...{ many: 3, colours: ["#ffffff", "#dcecf0"], size: [0.25, 0.7], lasts: 2200, thick: 25 },
    ...{ from: [0.3, 0.1], up: 0.9 },
  },
];
const spout: PuffDef[] = [
  {
    ...{ many: 46, colours: ["#ffffff", "#c4ecfa", "#7cc4e0"], size: [0.55, 0.3], lasts: 460, during: 200 },
    ...{ from: [0.3, 0.2], out: 0.7, up: 4.4, falls: 2.4 },
  },
  {
    ...{ many: 14, colours: ["#ffffff", "#e4f0f4"], size: [0.7, 2], lasts: 640, thick: 45 },
    ...{ from: [0.4, 0.2], out: 0.8, up: 2.6 },
  },
];
// Air that comes up out of quicksand: slow, or it would look like water
const seeps: PuffDef[] = [
  {
    ...{ many: 3, colours: ["#caa66a", "#a88450"], size: [0.12, 0.34], lasts: 2600, thick: 70 },
    ...{ from: [0.7, 0.02], up: 0.12 },
  },
];
const gate = (colours: readonly Colour[]): PuffDef[] => [
  {
    ...{ many: 16, colours, size: [0.32, 0.08], lasts: 1500, glows: true },
    ...{ from: [0.8, 0.1], ring: true, out: -0.35, up: 1.5, turns: 0.6 },
  },
];
/** Of one colour from bright to dark: what flies behind the shot, where it leaves and where it hits. */
const magic = (bright: Colour, main: Colour, dark: Colour): EffectDefs => {
  const glows = true;
  const colours = [bright, main, dark];
  const hit: PuffDef[] = [
    { many: 1, colours: [bright, main], size: [1.2, 2.8], lasts: 300, glows, thick: 80, from: [0, 1.25] },
    { many: 16, colours, size: [0.5, 0.15], lasts: 380, glows, from: [0.1, 1.25], out: 1.2, up: 0.5 },
  ];
  return {
    shoot: [
      { many: 9, colours, size: [0.45, 0.15], lasts: 260, glows, from: [0.55, 1.5], out: -0.4, turns: 0.4 },
    ],
    fly: [{ many: 30, colours, size: [0.75, 0.2], lasts: 260, glows, from: [0.09, 1.25], out: 0.15 }],
    impact: hit,
    cast: [
      { many: 14, colours, size: [0.45, 0.2], lasts: 480, glows, from: [0.7, 0.3], up: 1.6, turns: 0.5 },
    ],
  };
};
const fire: EffectDefs = {
  ...magic("#fff0b0", "#ff8a2a", "#8a1c08"),
  fly: [
    { many: 30, colours: ["#ffe9a0", "#ff8a2a", "#a02408"], size: [0.95, 0.25], lasts: 280, glows: true },
    { many: 9, colours: ["#5a4a44", "#3a3432"], size: [0.3, 0.6], lasts: 380, thick: 30, up: 0.4 },
  ],
};
const holy = magic("#fffbe0", "#ffd86a", "#a8701c");
const spirit = magic("#e8ffc8", "#8be04a", "#2f6a1c");
const violet = magic("#f6e4ff", "#b26bff", "#4a1f8a");
const blood = magic("#ffd0c0", "#ff4530", "#6a0c10");
const rune = magic("#e4faff", "#58c8ff", "#1c4a9a");
const grave = magic("#e0fff6", "#46e0bc", "#12605a");
const powder: EffectDefs = {
  shoot: [
    { ...sparks, many: 14, from: [0.1, 1], along: 1.8, lasts: 180 },
    { ...smoke, many: 12, along: 2.2, lasts: 520, thick: 75, from: [0.1, 1] },
  ],
};
/** What bursts in the hand of an alchemist or a plague bringer. */
const venom: readonly PuffDef[] = [
  { many: 12, colours: ["#c8f07a", "#6aa832"], size: [0.9, 2], lasts: 640, thick: 45, out: 1.8, up: 0.6 },
  {
    ...{ many: 16, colours: ["#eaffb0", "#8fd14a"], size: [0.5, 0.2], lasts: 460, glows: true },
    ...{ out: 1.9, up: 1.6, falls: 2.4 },
  },
];
/** What was in a storm jar, once for each place that it reaches. */
const lightning: readonly PuffDef[] = [
  { many: 1, colours: ["#8fd0ff"], size: [0.9, 1.7], lasts: 170, glows: true, from: [0, 0.6] },
  {
    ...{ many: 14, colours: ["#ffffff", "#a8e0ff", "#fff29a"], size: [0.35, 0.1], lasts: 420, glows: true },
    ...{ from: [0.5, 0.3], out: 1.9, up: 2.6, falls: 3 },
  },
];
/** Thick and grey, and in no hurry to go away. */
const fumes: readonly PuffDef[] = [
  { many: 14, colours: ["#d4d6dc", "#8c9098"], size: [0.9, 2.4], lasts: 1300, thick: 55, out: 1.5, up: 0.5 },
  { many: 8, colours: ["#6a6e78"], size: [0.7, 1.8], lasts: 1000, thick: 50, from: [0.4, 0.4], up: 1.1 },
];
/** Splinters of ice that fly far, and cold air that stays for a moment. */
const frost: readonly PuffDef[] = [
  {
    ...{ many: 16, colours: ["#ffffff", "#c8f0ff", "#7cc4f0"], size: [0.34, 0.12], lasts: 620, glows: true },
    ...{ from: [0.4, 0.4], out: 1.7, up: 2, falls: 3 },
  },
  {
    many: 9,
    colours: ["#eef9ff", "#c4e2f4"],
    size: [0.8, 1.9],
    lasts: 1100,
    thick: 40,
    from: [0.6, 0.3],
    out: 0.7,
  },
];
/** Thick and black, in heavy drops that do not fly far. */
const oil: readonly PuffDef[] = [
  {
    ...{ many: 22, colours: ["#4a3c58", "#241c2c", "#120e18"], size: [0.55, 0.3], lasts: 620, thick: 90 },
    ...{ from: [0.4, 0.5], out: 1.9, up: 1.5, falls: 3 },
  },
  { many: 8, colours: ["#6a5478", "#2c2234"], size: [0.8, 1.6], lasts: 520, thick: 45, out: 1.5, up: 0.3 },
];
/** Heavy feet. */
const heavy: EffectDefs = {
  step: [{ ...dust, many: 5 }],
  strike: [sparks, { ...dust, many: 9, out: 1.3, thick: 45 }],
};

const leaders: Readonly<Record<string, EffectDefs>> = {
  "humans.king": heavy,
  "orcs.warlord": heavy,
  "darkelves.queen": violet,
  "demons.overlord": { ...fire, ...heavy },
  "dwarves.runelord": { ...rune, ...heavy },
  "necromancers.deathking": { ...grave, ...heavy },
};
const kinds: Readonly<Record<string, EffectDefs>> = {
  "humans.priest": holy,
  "humans.archmage": rune,
  "humans.goliath": heavy,
  "orcs.shaman": spirit,
  "orcs.troll": heavy,
  "darkelves.witch": violet,
  "darkelves.weaver": violet,
  "darkelves.obsidian": heavy,
  "demons.spitter": fire,
  "demons.tormentor": blood,
  "demons.bloodpriest": blood,
  "demons.warlock": fire,
  "demons.behemoth": heavy,
  "dwarves.marksman": powder,
  "dwarves.runesmith": rune,
  "dwarves.cannoneer": powder,
  "dwarves.golem": heavy,
  "necromancers.caller": grave,
  "necromancers.wraith": blood,
  "necromancers.plague": { burst: venom },
  "necromancers.lich": grave,
  "necromancers.bonegiant": heavy,
};

const arrow: ShotDef = { colour: "#e9dcc0", size: [0.09, 1] };
const orb = (colour: Colour, wide = 0.36): ShotDef => ({ colour, size: [wide, wide * 1.3], glows: true });
const lump = (colour: Colour, wide = 0.34): ShotDef => ({ colour, size: [wide, wide] });
const shots: Readonly<Record<string, ShotDef>> = {
  "humans.crossbow": arrow,
  "humans.priest": orb("#ffe9a0"),
  "humans.archmage": orb("#a8e4ff", 0.44),
  "humans.grenadier": lump("#33343c"),
  "orcs.thrower": { colour: "#c4ccd2", size: [0.22, 0.6] },
  "orcs.shaman": orb("#b4f07a"),
  "orcs.hurler": lump("#8a8580", 0.6),
  "darkelves.archer": arrow,
  "darkelves.witch": orb("#d0a0ff"),
  "darkelves.knifer": { colour: "#d8dcea", size: [0.12, 0.6] },
  "darkelves.weaver": orb("#e2c4ff"),
  "darkelves.nighthunter": { colour: "#c79bff", size: [0.1, 1.2], glows: true },
  "demons.spitter": orb("#ffc070", 0.42),
  "demons.tormentor": orb("#ff7a5a"),
  "demons.bloodpriest": orb("#ff6a5a"),
  "demons.warlock": orb("#ffd080", 0.52),
  "dwarves.runesmith": orb("#a0e4ff"),
  "dwarves.bombardier": lump("#2c2c33"),
  "dwarves.cannoneer": lump("#26262c", 0.42),
  "necromancers.archer": arrow,
  "necromancers.caller": orb("#8af0d8"),
  "necromancers.plague": lump("#9ad14a"),
  "necromancers.lich": orb("#9affea", 0.46),
};
const glove = lump("#d83a3a", 0.62);
const cream = lump("#fff4e4", 0.5);
const spinner = lump("#e89a48", 0.72);

/** The same for every form of a kind. */
const forAll = <Def>(defs: Readonly<Record<string, Def>>): Record<string, Def> =>
  Object.fromEntries(
    Object.entries(defs).flatMap(([id, def]) => FORMS.map(({ end }): [string, Def] => [id + end, def])),
  );

export const effects: EffectsLook = {
  cues: {
    strike: [sparks],
    impact: [{ ...sparks, many: 8 }],
    block: [
      { ...sparks, many: 18, colours: ["#ffffff", "#bfe0ff", "#5a7aa8"], along: -0.8, out: 0.9 },
      { many: 1, colours: ["#ffffff"], size: [0.6, 1.5], lasts: 160, glows: true, from: [0, 1.35] },
    ],
    burst: [
      {
        ...{
          many: 34,
          colours: ["#fff2b8", "#ff9a30", "#b3300c"],
          size: [0.6, 0.2],
          lasts: 480,
          glows: true,
        },
        ...{ from: [0.4, 0.5], out: 2.7, up: 1.7, falls: 1.6 },
      },
      {
        ...{ many: 16, colours: ["#ffb347", "#6a5a52", "#3f3a38"], size: [0.7, 2.1], lasts: 620, thick: 55 },
        ...{ from: [0.5, 0.5], out: 1.6, up: 2 },
      },
    ],
    break: [
      {
        ...{ many: 14, colours: ["#b98a55", "#7a5534"], size: [0.26, 0.2], lasts: 480 },
        ...{ from: [0.3, 0.8], out: 1.3, up: 1.1, falls: 2 },
      },
      { ...dust, many: 8, out: 1 },
    ],
    push: [{ ...dust, many: 9, along: 1.1, during: 160 }],
    kick: [{ ...dust, many: 7 }],
    drop: [{ ...dust, many: 9, up: 0.8, thick: 45 }],
    rout: [{ ...dust, many: 10, out: 1.1 }],
    cast: magic("#fffbe0", "#ffd86a", "#a8701c").cast ?? [],
    heal: [
      {
        ...{ many: 20, colours: ["#f4ffd8", "#9cf07a", "#3c9a4a"], size: [0.62, 0.3], lasts: 420 },
        ...{ during: 160, glows: true, from: [0.65, 0.15], up: 1.9, turns: 0.35 },
      },
      { many: 1, colours: ["#d8ffb0"], size: [3.2, 3.8], lasts: 460, glows: true, thick: 95, from: [0, 1.1] },
    ],
    shield: [
      {
        ...{ many: 26, colours: ["#ffffff", "#9ccbff", "#3a6ad0"], size: [0.6, 0.3], lasts: 460 },
        ...{ glows: true, from: [0.9, 0.1], ring: true, up: 1.7, turns: 0.25 },
      },
      { many: 1, colours: ["#a8d0ff"], size: [3.2, 3.8], lasts: 460, glows: true, thick: 95, from: [0, 1.1] },
    ],
    poison: [
      {
        ...{ many: 9, colours: ["#93d13a", "#3f6a1c"], size: [0.8, 1.6], lasts: 440, thick: 45 },
        ...{ from: [0.4, 0.5], up: 1.2, out: 0.3 },
      },
      {
        ...{ many: 12, colours: ["#e2ffa0", "#8fd14a"], size: [0.45, 0.25], lasts: 440, glows: true },
        ...{ from: [0.5, 0.4], up: 1.5 },
      },
    ],
    sting: [
      {
        ...{ many: 16, colours: ["#ffe60a"], size: [0.34, 0.3], lasts: 640 },
        ...{ from: [1.3, 1.1], up: 0.5, out: -0.8, turns: 0.9 },
      },
      {
        ...{ many: 16, colours: ["#1c1206"], size: [0.3, 0.27], lasts: 640 },
        ...{ from: [1.2, 1.3], up: 0.5, out: -0.7, turns: -0.9 },
      },
    ],
    barrier: [
      {
        ...{ many: 16, colours: ["#fff6d0", "#ffb54a", "#7a4a10"], size: [0.6, 0.3], lasts: 440 },
        ...{ glows: true, from: [1, 0.05], ring: true, up: 1.3 },
      },
    ],
  },
  // The last is nobody: what runs out of a pot
  units: {
    ...forAll(kinds),
    ...asBefore(kinds),
    ...leaders,
    cauldron: { burst: venom },
    ...{ "geyser-east-hot": { burst: spout }, "geyser-west-hot": { burst: spout } },
    "storm-jar": { burst: lightning },
    "frost-pot": { burst: frost },
    "smoke-pot": { burst: fumes },
    "oil-keg": { burst: oil },
  },
  shots: {
    ...forAll(shots),
    ...asBefore(shots),
    "jack-box": glove,
    "jack-box-last": glove,
    "cake-stand": cream,
    "cake-stand-two": cream,
    "cake-stand-one": cream,
    "boomerang-rack": spinner,
  },
  poisoned: [
    {
      ...{
        many: 5,
        colours: ["#d6ff8a", "#7cc23a"],
        size: [0.35, 0.55],
        lasts: 1900,
        glows: true,
        thick: 80,
      },
      ...{ from: [0.45, 0.5], up: 1.5 },
    },
  ],
  // Bees that go round and round
  chased: [
    {
      ...{ many: 11, colours: ["#ffe60a"], size: [0.3, 0.3], lasts: 1500 },
      ...{ from: [0.85, 1.1], ring: true, up: 0.6, turns: 1.4 },
    },
    {
      ...{ many: 11, colours: ["#1c1206"], size: [0.27, 0.27], lasts: 1300 },
      ...{ from: [0.75, 1.5], ring: true, up: 0.4, turns: -1.6 },
    },
  ],
  shielded: [
    {
      ...{ many: 5, colours: ["#e4f2ff", "#6aa4ff"], size: [0.45, 0.35], lasts: 3400, glows: true },
      ...{ thick: 90, from: [0.92, 0.15], ring: true, up: 0.4, turns: 0.5 },
    },
  ],
  // Plates of gold that go around it, higher up than a shield
  warded: [
    {
      ...{ many: 8, colours: ["#fff6d0", "#e0b04a"], size: [0.6, 0.6], lasts: 2600, glows: true },
      ...{ thick: 95, from: [0.95, 1.1], ring: true, turns: 0.6 },
    },
  ],
  // Stars that go round above the head
  stunned: [
    {
      ...{ many: 6, colours: ["#ffffff", "#ffe27a"], size: [0.6, 0.5], lasts: 1600, glows: true },
      ...{ from: [0.55, 1.9], ring: true, turns: 1 },
    },
  ],
  // Embers that rise: the next blow of this one is worth getting out of the way
  roused: [
    {
      ...{
        many: 18,
        colours: ["#fff0a0", "#ff8a2a", "#c02a10"],
        size: [0.62, 0.16],
        lasts: 900,
        glows: true,
      },
      ...{ from: [0.6, 0.2], up: 2.1, turns: 0.15 },
    },
  ],
  // Low banks that drift over the whole field, thin enough to look through
  mist: [
    {
      ...{ many: 26, colours: ["#e4ecf4", "#ccd8e6"], size: [4, 7], lasts: 14000, thick: 22 },
      ...{ from: [1, 0.3], up: 0.4, turns: 0.1 },
    },
  ],
  // Thin at the feet and thick above: who stands in it can still be seen
  steaming: [
    {
      ...{ many: 7, colours: ["#ffffff", "#dcebf2"], size: [0.7, 1.9], lasts: 2200, thick: 30 },
      ...{ from: [0.7, 0.15], up: 1.1, turns: 0.08 },
    },
  ],
  // Low enough that a figure in it can still be told apart
  burning: [
    {
      ...{ many: 15, colours: ["#ffe28a", "#ff7a1e", "#8a1c08"], size: [1.05, 0.2], lasts: 640, glows: true },
      ...{ from: [0.8, 0.12], up: 1.5, thick: 85 },
    },
    {
      ...{ many: 2, colours: ["#5a4a44", "#3a3432"], size: [0.5, 1.2], lasts: 1500, thick: 22 },
      ...{ from: [0.6, 1], up: 1.9 },
    },
  ],
  // Light that rises from the ring and turns: seen from every side that this is a way
  grounds: {
    quicksand: seeps,
    ...{ "geyser-east": wisps, "geyser-west": wisps, "geyser-east-hot": bubbles, "geyser-west-hot": bubbles },
    ...{ "stream-east": foam, "stream-west": foam, "stream-up": foam, "stream-down": foam },
    "moon-gate": gate(["#efe6ff", "#a184ff", "#5a3fd0"]),
    "sun-gate": gate(["#fff6d8", "#ffc04a", "#e0701e"]),
  },
  obstacles: {
    // The fuse says that it can burst
    barrel: [
      {
        ...{
          many: 8,
          colours: ["#fff3c4", "#ffa040", "#b03a10"],
          size: [0.45, 0.15],
          lasts: 620,
          glows: true,
        },
        ...{ from: [0.05, 1.5], out: 0.25, up: 0.45, falls: 0.2 },
      },
    ],
    "bomb-lit": [
      {
        ...{ many: 14, colours: ["#ffffff", "#ffd060", "#ff5a20"], size: [0.34, 0.1], lasts: 420 },
        ...{ glows: true, from: [0.08, 1.4], out: 0.7, up: 0.7, falls: 1.2 },
      },
      {
        ...{ many: 3, colours: ["#8c8890", "#5c5860"], size: [0.2, 0.5], lasts: 1300, thick: 40 },
        ...{ from: [0.08, 1.5], out: 0.12, up: 0.7 },
      },
    ],
    "swap-stone": [
      {
        ...{ many: 5, colours: ["#ffffff", "#7ce8e0", "#b890ff"], size: [0.16, 0.06], lasts: 1500 },
        ...{ glows: true, from: [0.5, 0.4], out: 0.05, up: 0.55 },
      },
    ],
    // Breath, slow as long as it sleeps, and sparks in it before the fire comes
    "dragon-asleep": [
      {
        ...{ many: 2, colours: ["#d8dce4", "#a8acb8"], size: [0.1, 0.35], lasts: 2600, thick: 30 },
        ...{ from: [0.55, 0.5], out: 0.15, up: 0.5 },
      },
    ],
    "dragon-restless": [
      {
        ...{ many: 4, colours: ["#c8ccd4", "#8c9098"], size: [0.12, 0.45], lasts: 1700, thick: 40 },
        ...{ from: [0.55, 0.6], out: 0.2, up: 0.6 },
      },
    ],
    "dragon-waking": [
      {
        ...{ many: 9, colours: ["#fff3c4", "#ffa040", "#d03a10"], size: [0.26, 0.08], lasts: 800 },
        ...{ glows: true, from: [0.6, 0.8], out: 0.3, up: 0.8 },
      },
      {
        ...{ many: 4, colours: ["#8c8890", "#5c5860"], size: [0.15, 0.5], lasts: 1200, thick: 45 },
        ...{ from: [0.55, 0.8], out: 0.2, up: 0.7 },
      },
    ],
    "scapegoat-cross": [
      {
        ...{ many: 5, colours: ["#ffffff", "#d8dce4"], size: [0.1, 0.3], lasts: 700, thick: 50 },
        ...{ from: [0.8, 1], out: 0.35, up: 0.3 },
      },
    ],
    "voodoo-doll": [
      {
        ...{ many: 3, colours: ["#ffd0e0", "#c060a0"], size: [0.12, 0.05], lasts: 1700, glows: true },
        ...{ from: [0.45, 0.5], out: 0.05, up: 0.5 },
      },
    ],
    "totem-left": [
      {
        ...{ many: 5, colours: ["#ffffff", "#9cf0e8", "#f0c050"], size: [0.18, 0.06], lasts: 1500 },
        ...{ glows: true, from: [0.5, 0.3], out: 0.1, up: 0.8 },
      },
    ],
    "totem-right": [
      {
        ...{ many: 5, colours: ["#ffffff", "#ffb080", "#e04050"], size: [0.18, 0.06], lasts: 1500 },
        ...{ glows: true, from: [0.5, 0.3], out: 0.1, up: 0.8 },
      },
    ],
    "storm-jar": [
      {
        ...{
          many: 4,
          colours: ["#ffffff", "#a8e0ff", "#fff29a"],
          size: [0.28, 0.08],
          lasts: 380,
          glows: true,
        },
        ...{ from: [0.2, 1.5], out: 0.5, up: 0.5, falls: 0.6 },
      },
    ],
    "smoke-pot": [
      {
        ...{ many: 4, colours: ["#c8ccd4", "#8c9098"], size: [0.25, 0.7], lasts: 1700, thick: 45 },
        ...{ from: [0.2, 1.3], out: 0.15, up: 0.6 },
      },
    ],
    "frost-pot": [
      {
        ...{ many: 5, colours: ["#ffffff", "#c8ecff"], size: [0.3, 0.6], lasts: 1500, thick: 45 },
        ...{ from: [0.35, 1.1], out: 0.25, up: -0.4 },
      },
    ],
    // It leaks: this will not hold for long
    "river-dam": [
      {
        ...{ many: 8, colours: ["#ffffff", "#a8dcf4"], size: [0.16, 0.1], lasts: 900, thick: 80 },
        ...{ from: [0.4, 0.7], out: 0.35, up: 0.1, falls: 0.7 },
      },
    ],
    // Some are always on their way
    beehive: [
      {
        ...{ many: 6, colours: ["#ffe60a", "#7a5a10"], size: [0.26, 0.26], lasts: 1900 },
        ...{ from: [0.6, 1.1], ring: true, up: 0.4, turns: 0.9 },
      },
    ],
    // Over the six hexes around it, and the way they will go
    ...Object.fromEntries(
      ["turntable", "turntable-last"].map((id) => [
        id,
        [
          {
            ...{ many: 16, colours: ["#d8fff0", "#4fd8a8"], size: [0.26, 0.1], lasts: 2600, glows: true },
            ...{ from: [1.75, 0.12], ring: true, turns: 0.22 },
          },
        ],
      ]),
    ),
    // As far as it reaches, and all of it moves inwards
    ...Object.fromEntries(
      ["lodestone", "lodestone-last"].map((id) => [
        id,
        [
          {
            ...{ many: 14, colours: ["#c4f4ff", "#5ac8ff"], size: [0.12, 0.34], lasts: 1700, glows: true },
            ...{ from: [1.7, 0.3], ring: true, out: -0.9, up: 0.5 },
          },
        ],
      ]),
    ),
    cage: [
      {
        ...{ many: 5, colours: ["#fffbe0", "#ffd34d"], size: [0.26, 0.05], lasts: 1100, glows: true },
        ...{ from: [0.5, 1.5], out: 0.1, up: 0.5 },
      },
    ],
    // It boils, and says what is in it
    cauldron: [
      {
        ...{ many: 9, colours: ["#e4ffb0", "#8fd14a", "#4a7a2a"], size: [0.2, 0.5], lasts: 1300, thick: 45 },
        ...{ from: [0.32, 1.2], out: 0.15, up: 0.8, turns: 0.1 },
      },
    ],
    // Up to the middle of the hexes around: so far it helps
    "war-banner": [
      {
        ...{
          many: 24,
          colours: ["#fff0c0", "#ff9a5a", "#c0392b"],
          size: [0.6, 0.2],
          lasts: 1900,
          glows: true,
        },
        ...{ from: [1.9, 0.15], ring: true, up: 0.9, turns: 0.12 },
      },
    ],
    // As far as it helps, like the banner
    "heal-tree": [
      {
        ...{
          many: 18,
          colours: ["#f4ffd8", "#a8f08a", "#ffb8d8"],
          size: [0.4, 0.16],
          lasts: 2600,
          glows: true,
        },
        ...{ from: [1.9, 0.15], ring: true, up: 0.7, turns: 0.08 },
      },
    ],
    // Seen from afar that something is to be had here
    chest: [
      {
        ...{ many: 6, colours: ["#fffbe0", "#ffd34d"], size: [0.3, 0.05], lasts: 900, glows: true },
        ...{ from: [0.4, 0.9], out: 0.1, up: 0.5 },
      },
    ],
  },
};
