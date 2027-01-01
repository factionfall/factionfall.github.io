// How everybody looks: put together from the parts of look/kit.bin (docs/ASSETS.md), painted anew, with some additions of
// our own. Higher ranks are bigger and carry more.
import type { Vec } from "../../../src/story/figure.ts";
import type { ModelDef, ModelsLook, ThingDef } from "../../../src/story/model.ts";
import type { Colour } from "../../../src/story/types.ts";
import { leaders } from "./bosses.ts";
import { bed, rack } from "./drowsy.ts";
import { effects } from "./effects.ts";
import { finer } from "./finery.ts";
import { flying } from "./flying.ts";
import { fusedLooks } from "./fused.ts";
import { moods } from "./moods.ts";
import { chilli, rod } from "./outing.ts";
import {
  BASH,
  BLUE,
  BONE,
  body,
  CROSSBOW,
  cloth,
  DEVIL,
  dead,
  devil,
  dwarf,
  elf,
  GOLD,
  GREEN,
  HAIR,
  hair,
  human,
  kind,
  ONE_HAND,
  ORC,
  orc,
  PINK,
  PURPLE,
  RED,
  STAB,
  STAFF,
  shine,
  skin,
  skull,
  steel,
  THROW,
  TWO_HANDS,
  TWO_WEAPONS,
  tail,
  WINE,
} from "./peoples.ts";
import { preludes } from "./preludes.ts";
import { robberLooks } from "./robbers.ts";
import { shaped } from "./roles.ts";
import { skits } from "./skits.ts";
import { cakes, tub } from "./slapstick.ts";
import { town } from "./town.ts";
import { goat, jack } from "./toys.ts";
import { unlocked } from "./unlocked.ts";

const figures: Record<string, ModelDef> = Object.fromEntries([
  // Humans: steel and blue
  ...kind(
    "humans.swordsman",
    human({
      parts: body("Knight", "Mage_Head", "1H_Sword", "Round_Shield"),
      paint: [...cloth(RED, "faction"), [HAIR.black, "#6b3f24"]],
      moves: ONE_HAND,
    }),
    { parts: body("Knight", "Knight_Head", "Knight_Helmet", "1H_Sword", "Badge_Shield") },
    { parts: body("Knight", "Knight_Head", "Knight_Helmet", "Knight_Cape", "1H_Sword", "Badge_Shield") },
  ),
  ...kind(
    "humans.crossbow",
    human({
      parts: body("Rogue", "Rogue_Head", "2H_Crossbow"),
      paint: cloth(GREEN, "faction"),
      moves: CROSSBOW,
    }),
    { parts: body("Rogue", "Rogue_Head_Hooded", "2H_Crossbow") },
    { parts: body("Rogue", "Rogue_Head_Hooded", "Rogue_Cape", "2H_Crossbow") },
  ),
  ...kind(
    "humans.guard",
    human({
      parts: body("Knight", "Knight_Head", "Knight_Helmet", "1H_Sword", "Rectangle_Shield"),
      paint: [...cloth(RED, "faction"), ["#6b625c", "faction"]],
      size: [1.12, 1.04],
      moves: BASH,
    }),
    { parts: body("Knight", "Knight_Head", "Knight_Helmet", "Knight_Cape", "1H_Sword", "Spike_Shield") },
    { paint: [["#7f898e", GOLD]] },
  ),
  ...kind(
    "humans.priest",
    human({
      parts: body("Mage", "Mage_Head", "2H_Staff"),
      paint: [
        ...cloth(PURPLE, "#e9e4d6"),
        ...cloth(PINK, "faction"),
        [HAIR.black, "#c9a25e"],
        ["#4eae71", "#ffe28a"],
      ],
      moves: STAFF,
      halos: shine("#ffe28a"),
    }),
    { parts: body("Mage", "Mage_Head", "Mage_Cape", "2H_Staff", "Spellbook_open") },
    { paint: [["#9aa6ac", GOLD]] },
  ),
  ...kind(
    "humans.champion",
    human({
      parts: body("Knight", "Knight_Head", "Knight_Helmet", "Knight_Cape", "2H_Sword"),
      paint: cloth(RED, "faction"),
      size: [1.1, 1.1],
      moves: TWO_HANDS,
    }),
    { paint: [["#98a4aa", GOLD]] },
    {
      paint: [
        ["#7f898e", GOLD],
        ["#a5b2b8", "#fff0c0"],
      ],
    },
  ),

  // Orcs: green, broad, furs
  ...kind(
    "orcs.brawler",
    orc({
      parts: body("Barbarian", "Barbarian_Head", "1H_Axe"),
      paint: cloth(BLUE, "faction"),
      moves: ONE_HAND,
    }),
    { parts: body("Barbarian", "Barbarian_Head", "1H_Axe", "Barbarian_Round_Shield") },
    { parts: body("Barbarian", "Barbarian_Head", "Barbarian_Hat", "1H_Axe", "Barbarian_Round_Shield") },
  ),
  ...kind(
    "orcs.thrower",
    orc({
      parts: body("Rogue", "Barbarian_Head", "1H_Axe"),
      paint: [...cloth(GREEN, "#7b5a3a"), ["#889398", "faction"]],
      moves: THROW,
    }),
    { parts: body("Rogue", "Barbarian_Head", "1H_Axe", "1H_Axe_Offhand") },
    { parts: body("Rogue", "Barbarian_Head", "Barbarian_Cape", "1H_Axe", "1H_Axe_Offhand") },
  ),
  ...kind(
    "orcs.basher",
    orc({
      parts: body("Barbarian", "Barbarian_Head", "Skeleton_Shield_Large_A", "Skeleton_Axe"),
      paint: cloth(BLUE, "faction"),
      size: [1.3, 1.1],
      moves: BASH,
    }),
    {
      parts: body("Barbarian", "Barbarian_Head", "Barbarian_Cape", "Skeleton_Shield_Large_A", "Skeleton_Axe"),
    },
    { parts: body("Knight", "Barbarian_Head", "Barbarian_Cape", "Skeleton_Shield_Large_A", "Skeleton_Axe") },
  ),
  ...kind(
    "orcs.shaman",
    orc({
      parts: body("Mage", "Barbarian_Head", "Barbarian_Hat", "Skeleton_Staff"),
      paint: [...cloth(PURPLE, "#6b4a33"), ...cloth(PINK, "faction")],
      moves: STAFF,
      halos: shine("#9be85a"),
    }),
    { parts: body("Mage", "Barbarian_Head", "Barbarian_Hat", "Mage_Cape", "Skeleton_Staff") },
    { paint: [["#9aa6ac", GOLD]] },
  ),
  ...kind(
    "orcs.berserker",
    orc({
      parts: body("Barbarian", "Barbarian_Head", "2H_Axe"),
      paint: [...cloth(BLUE, ORC), ["#d0d8db", "faction"]],
      size: [1.24, 1.16],
      moves: TWO_HANDS,
    }),
    { parts: body("Barbarian", "Barbarian_Head", "Barbarian_Cape", "2H_Axe") },
    { parts: body("Barbarian", "Barbarian_Head", "Barbarian_Hat", "Barbarian_Cape", "2H_Axe") },
  ),

  // Dark elves: slender, violet skin, white hair
  ...kind(
    "darkelves.blade",
    elf({
      parts: body("Rogue", "Rogue_Head", "1H_Sword"),
      paint: [...cloth(GREEN, "#3a3350"), ["#889398", "faction"]],
      moves: STAB,
    }),
    { parts: body("Rogue", "Rogue_Head", "1H_Sword", "1H_Sword_Offhand"), moves: TWO_WEAPONS },
    {
      parts: body("Rogue", "Rogue_Head", "Rogue_Cape", "1H_Sword", "1H_Sword_Offhand"),
      paint: [["#009156", "faction"]],
    },
  ),
  ...kind(
    "darkelves.archer",
    elf({
      parts: body("Rogue", "Rogue_Head_Hooded", "2H_Crossbow"),
      paint: [...cloth(GREEN, "#4a3f6b"), [HAIR.brown, "faction"]],
      extra: [],
      moves: CROSSBOW,
    }),
    { parts: body("Rogue", "Rogue_Head_Hooded", "Rogue_Cape", "2H_Crossbow") },
    { paint: cloth(GREEN, "faction") },
  ),
  ...kind(
    "darkelves.warden",
    elf({
      parts: body("Knight", "Rogue_Head", "Skeleton_Blade", "Spike_Shield"),
      paint: [...steel("#554f73"), ...cloth(RED, "faction")],
      size: [1, 1.08],
      moves: BASH,
    }),
    { parts: body("Knight", "Rogue_Head", "Knight_Cape", "Skeleton_Blade", "Spike_Shield") },
    { paint: [["#98a4aa", "faction"]] },
  ),
  ...kind(
    "darkelves.witch",
    elf({
      parts: body("Mage", "Mage_Head", "1H_Wand", "Spellbook_open"),
      paint: [...cloth(PURPLE, "#3b2f57"), ["#9aa6ac", "faction"], ["#838d93", "faction"]],
      moves: STAFF,
      halos: shine("#b878ff", [0, 0.68, 0]),
    }),
    { parts: body("Mage", "Mage_Head", "Mage_Cape", "1H_Wand", "Spellbook_open") },
    {
      parts: body("Mage", "Mage_Head", "Mage_Cape", "Skeleton_Mage_Hat", "1H_Wand", "Spellbook_open"),
      paint: cloth(WINE, "#3b2f57"),
    },
  ),
  ...kind(
    "darkelves.assassin",
    elf({
      parts: body("Rogue", "Rogue_Head_Hooded", "Rogue_Cape", "Knife", "Knife_Offhand"),
      paint: [...cloth(GREEN, "#241f33"), [HAIR.brown, "faction"], ["#889398", "faction"]],
      size: [0.95, 1.1],
      moves: TWO_WEAPONS,
    }),
    { paint: [["#697175", "faction"]] },
    { paint: [["#99a5ab", "#f3e6ff"]] },
  ),

  // Demons: red, horned, with a tail
  ...kind(
    "demons.imp",
    devil(0.2)({
      parts: body("Barbarian", "Rogue_Head", "Skeleton_Blade"),
      paint: [...cloth(BLUE, DEVIL), ["#d0d8db", "#3a2326"], ["#63554d", "#3a2326"]],
      size: [0.92, 0.88],
      moves: ONE_HAND,
    }),
    { parts: body("Barbarian", "Rogue_Head", "Skeleton_Blade", "Skeleton_Shield_Small_A") },
    { size: [1, 0.95] },
  ),
  ...kind(
    "demons.spitter",
    devil(0.3)({
      parts: body("Mage", "Rogue_Head", "Throwable"),
      paint: [...cloth(PURPLE, "#4a1d22"), ["#9aa6ac", "faction"], ["#675950", "#ff8a3a"]],
      moves: { ...STAFF, cast: { clip: "Throw", hit: 0.45 }, shoot: { clip: "Throw", hit: 0.45 } },
      halos: shine("#ff8a3a", [0, 0.1, 0]),
    }),
    { parts: body("Mage", "Rogue_Head", "Mage_Cape", "Throwable"), paint: cloth(PINK, "faction") },
    { paint: [["#4c4876", "#7a2222"]] },
  ),
  ...kind(
    "demons.horned",
    devil(0.55)({
      parts: body("Knight", "Barbarian_Head", "Skeleton_Axe", "Skeleton_Shield_Large_A"),
      paint: [...steel("#5a4347"), ...cloth(RED, "faction")],
      size: [1.22, 1.08],
      moves: BASH,
    }),
    { parts: body("Knight", "Barbarian_Head", "Knight_Cape", "Skeleton_Axe", "Skeleton_Shield_Large_A") },
    { paint: [["#98a4aa", "#ffb04a"]] },
  ),
  ...kind(
    "demons.tormentor",
    devil(0.45)({
      parts: body("Skeleton_Mage", "Mage_Head", "Skeleton_Staff"),
      paint: [...cloth(WINE, "faction"), ...cloth(BONE, DEVIL), ["#837c76", "#3a2326"]],
      size: [0.96, 1.08],
      moves: STAFF,
      halos: shine("#ff5a3a"),
    }),
    {
      parts: body("Skeleton_Mage", "Mage_Head", "Mage_Cape", "Skeleton_Staff"),
      paint: cloth(PINK, "#3a1518"),
    },
    { paint: [["#837c76", "#ffb04a"]] },
  ),
  ...kind(
    "demons.fiend",
    devil(0.75)({
      parts: body("Barbarian", "Barbarian_Head", "2H_Axe"),
      paint: [...cloth(BLUE, DEVIL), ["#d0d8db", "faction"], ["#727e86", "#5a4347"]],
      size: [1.28, 1.22],
      moves: TWO_HANDS,
    }),
    {
      parts: body("Barbarian", "Barbarian_Head", "Barbarian_Cape", "2H_Axe"),
      paint: [["#6d5e55", "#3a1518"]],
    },
    { paint: [["#727e86", "#ffb04a"]] },
  ),

  // Dwarves: short, broad, bearded
  ...kind(
    "dwarves.axeman",
    dwarf("#c8742f")({
      parts: body("Knight", "Barbarian_Head", "1H_Axe", "Round_Shield"),
      paint: [...cloth(RED, "faction"), ["#6b625c", "faction"], ["#6c5e55", "faction"]],
      moves: ONE_HAND,
    }),
    { parts: body("Knight", "Barbarian_Head", "Skeleton_Warrior_Helmet", "1H_Axe", "Round_Shield") },
    {
      parts: body(
        "Knight",
        "Barbarian_Head",
        "Skeleton_Warrior_Helmet",
        "Knight_Cape",
        "1H_Axe",
        "Badge_Shield",
      ),
    },
  ),
  ...kind(
    "dwarves.marksman",
    dwarf("#6b4a33")({
      parts: body("Rogue", "Barbarian_Head", "2H_Crossbow"),
      paint: [...cloth(GREEN, "faction")],
      moves: CROSSBOW,
    }),
    { parts: body("Rogue", "Barbarian_Head", "Rogue_Cape", "2H_Crossbow") },
    { parts: body("Knight", "Barbarian_Head", "Rogue_Cape", "2H_Crossbow") },
  ),
  ...kind(
    "dwarves.shieldbearer",
    dwarf("#8f8b86")({
      parts: body("Knight", "Barbarian_Head", "Skeleton_Warrior_Helmet", "1H_Axe", "Rectangle_Shield"),
      paint: [...cloth(RED, "faction"), ["#6c5d54", "faction"]],
      size: [1.28, 0.86],
      moves: BASH,
    }),
    {
      parts: body(
        "Knight",
        "Barbarian_Head",
        "Skeleton_Warrior_Helmet",
        "Knight_Cape",
        "1H_Axe",
        "Rectangle_Shield",
      ),
    },
    { paint: [["#98a4aa", GOLD]] },
  ),
  ...kind(
    "dwarves.runesmith",
    dwarf("#eee8dc")({
      parts: body("Mage", "Barbarian_Head", "2H_Staff"),
      paint: [
        ...cloth(PURPLE, "#4b5c74"),
        ...cloth(PINK, "faction"),
        ["#4eae71", "#6fd6ff"],
        ["#9aa6ac", "faction"],
      ],
      moves: STAFF,
      halos: shine("#6fd6ff"),
    }),
    { parts: body("Mage", "Barbarian_Head", "Mage_Cape", "2H_Staff") },
    { paint: [["#737c81", GOLD]] },
  ),
  ...kind(
    "dwarves.bombardier",
    dwarf("#2f2a2a")({
      parts: body("Barbarian", "Barbarian_Head", "Throwable", "Mug"),
      paint: [...cloth(BLUE, "faction"), ["#675950", "#2c2c33"]],
      size: [1.2, 0.84],
      moves: { ...THROW, strike: { clip: "Unarmed_Melee_Attack_Punch_A", hit: 0.4 } },
    }),
    { parts: body("Barbarian", "Barbarian_Head", "Barbarian_Cape", "Throwable", "Mug") },
    { parts: body("Knight", "Barbarian_Head", "Barbarian_Cape", "Throwable", "Mug") },
  ),

  // The dead: bones, dark cloth, glowing eyes
  ...kind(
    "necromancers.skeleton",
    dead({
      parts: body("Skeleton_Minion", ...skull("Skeleton_Minion"), "Skeleton_Minion_Cloak", "Skeleton_Blade"),
      paint: [["#af6d51", "faction"]],
      moves: ONE_HAND,
    }),
    {
      parts: body(
        "Skeleton_Minion",
        ...skull("Skeleton_Minion"),
        "Skeleton_Minion_Cloak",
        "Skeleton_Blade",
        "Skeleton_Shield_Small_A",
      ),
    },
    {
      parts: body(
        "Skeleton_Warrior",
        ...skull("Skeleton_Warrior"),
        "Skeleton_Warrior_Cloak",
        "Skeleton_Blade",
        "Skeleton_Shield_Small_A",
      ),
      paint: cloth(WINE, "faction"),
    },
  ),
  ...kind(
    "necromancers.archer",
    dead({
      parts: body("Skeleton_Rogue", ...skull("Skeleton_Rogue"), "Skeleton_Crossbow"),
      paint: cloth(WINE, "faction"),
      moves: { ...CROSSBOW, shoot: { clip: "1H_Ranged_Shoot", hit: 0.3 } },
    }),
    { parts: body("Skeleton_Rogue", ...skull("Skeleton_Rogue"), "Skeleton_Rogue_Hood", "Skeleton_Crossbow") },
    {
      parts: body(
        "Skeleton_Rogue",
        ...skull("Skeleton_Rogue"),
        "Skeleton_Rogue_Hood",
        "Skeleton_Rogue_Cape",
        "Skeleton_Crossbow",
      ),
    },
  ),
  ...kind(
    "necromancers.boneguard",
    dead({
      parts: body(
        "Skeleton_Warrior",
        ...skull("Skeleton_Warrior"),
        "Skeleton_Axe",
        "Skeleton_Shield_Large_A",
      ),
      paint: [...cloth(WINE, "faction"), ["#67605a", "faction"]],
      size: [1.15, 1.05],
      moves: BASH,
    }),
    {
      parts: body(
        "Skeleton_Warrior",
        ...skull("Skeleton_Warrior"),
        "Skeleton_Warrior_Helmet",
        "Skeleton_Axe",
        "Skeleton_Shield_Large_A",
      ),
    },
    {
      parts: body(
        "Skeleton_Warrior",
        ...skull("Skeleton_Warrior"),
        ...["Skeleton_Warrior_Helmet", "Skeleton_Warrior_Cloak", "Skeleton_Axe", "Skeleton_Shield_Large_A"],
      ),
    },
  ),
  ...kind(
    "necromancers.caller",
    dead({
      parts: body("Skeleton_Mage", ...skull("Skeleton_Mage", "Skull"), "Skeleton_Staff"),
      paint: [...cloth(WINE, "#2f3a4a"), ["#837c76", "faction"]],
      moves: STAFF,
      halos: shine("#5affd6"),
    }),
    {
      parts: body("Skeleton_Mage", ...skull("Skeleton_Mage", "Skull"), "Skeleton_Mage_Hat", "Skeleton_Staff"),
    },
    { paint: cloth(WINE, "faction") },
  ),
  ...kind(
    "necromancers.reaper",
    dead({
      parts: body(
        "Skeleton_Warrior",
        ...skull("Skeleton_Rogue"),
        "Skeleton_Rogue_Hood",
        "Skeleton_Rogue_Cape",
        "2H_Axe",
      ),
      paint: [...cloth(WINE, "#262b38"), ["#4a6678", "faction"], ["#727e86", "#aab4c4"]],
      size: [1.1, 1.16],
      moves: TWO_HANDS,
    }),
    { paint: cloth(WINE, "#1d5f5a") },
    { paint: cloth(WINE, "faction") },
  ),
]);

/** Brought here by others (factions/summoned.ts): smaller than everybody else, so that nobody takes them for a fighter. */
const summoned: Record<string, ModelDef> = {
  "unit.necromancers.risen": dead({
    parts: body("Skeleton_Minion", ...skull("Skeleton_Minion"), "Skeleton_Blade"),
    paint: [["#af6d51", "#4a4038"]],
    size: [0.84, 0.82],
    moves: ONE_HAND,
  }),
  "unit.demons.ember": devil(0.08)({
    parts: body("Barbarian", "Rogue_Head"),
    paint: cloth(BLUE, "#ff8a3a"),
    size: [0.68, 0.62],
    head: 1.15,
    moves: ONE_HAND,
    halos: shine("#ff8a3a", [0, 0.2, 0], "hips", 1.6),
  }),
};

/** A great crossbow on a post. Its string is drawn as long as there is a bolt on it, and the second one waits beside it. */
function ballista(bolts: number): ThingDef {
  const limb = (paint: Colour, from: Vec, to: Vec, width: readonly [number, number]) =>
    ({ shape: "limb", bone: "", paint, from, to, width }) as const;
  const hook: Vec = bolts > 0 ? [-0.45, 0.98, 0] : [0.24, 0.98, 0];
  const bolt = (from: Vec, to: Vec) => [
    limb("#e8d0a0", from, to, [0.05, 0.05]),
    limb("#d0d8db", to, [to[0] * 1.32, to[1] + (to[1] - from[1]) * 0.2, to[2]], [0.11, 0.01]),
  ];
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      { shape: "tube", bone: "", paint: "#5a3a2c", from: [0, 0, 0], to: [0, 0.14, 0], width: [0.62, 0.56] },
      limb("#8a5a3a", [0, 0.1, 0], [0, 0.85, 0], [0.2, 0.15]),
      limb("#96643c", [-0.85, 0.82, 0], [0.62, 0.92, 0], [0.13, 0.12]),
      ...[-1, 1].flatMap((side) => [
        limb("#737c81", [0.5, 0.95, 0], [0.42, 0.98, side * 0.5], [0.11, 0.08]),
        limb("#737c81", [0.42, 0.98, side * 0.5], [0.2, 0.98, side * 0.9], [0.08, 0.05]),
        limb("#efe6d0", [0.2, 0.98, side * 0.9], hook, [0.025, 0.025]),
      ]),
      ...(bolts > 0 ? bolt([-0.45, 1.04, 0], [0.7, 1.08, 0]) : []),
      ...(bolts > 1 ? bolt([-0.3, 0.1, 0.62], [-0.3, 1.1, 0.42]) : []),
    ],
  };
}

/** Two glass bulbs between two wheels, held by three posts. The sand says which way it stands, and turned the wheels are violet. */
function hourglass(turned: boolean): ThingDef {
  const wheel = turned ? ("#7a4fc0" as const) : ("#c08a3c" as const);
  const post = turned ? ("#5c3a94" as const) : ("#8a5c24" as const);
  const sand = "#ffd66a";
  const glass = "#cfeaf4";
  // The lower one first
  const bulbs = [
    { from: [0, 0.2, 0], to: [0, 0.78, 0], width: [0.42, 0.08], paint: turned ? sand : glass },
    { from: [0, 0.78, 0], to: [0, 1.36, 0], width: [0.08, 0.42], paint: turned ? glass : sand },
  ] as const;
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      ...[0.06, 1.36].map((height) => ({
        ...{ shape: "tube" as const, bone: "", paint: wheel, width: [0.6, 0.6] as const },
        ...{ from: [0, height, 0] as const, to: [0, height + 0.13, 0] as const },
      })),
      ...bulbs.map((one) => ({ ...{ shape: "tube" as const, bone: "" }, ...one })),
      ...[0, 1, 2].map((index) => {
        const angle = (index * 2 * Math.PI) / 3 + Math.PI / 2;
        const [x, z] = [Math.cos(angle) * 0.5, Math.sin(angle) * 0.5];
        return {
          ...{ shape: "limb" as const, bone: "", paint: post, width: [0.06, 0.06] as const },
          ...{ from: [x, 0.12, z] as const, to: [x, 1.42, z] as const },
        };
      }),
      { shape: "ball", bone: "", paint: "#fff2c0", at: [0, 0.78, 0], size: [0.1, 0.1, 0.1] },
    ],
  };
}

/** Round and black with a cord. Lit it is red, and the cord is shorter and glows. */
function bomb(lit: boolean): ThingDef {
  const [body, shine, neck] = lit
    ? (["#b02a2a", "#ff8a5c", "#5c1a1a"] as const)
    : (["#2c3040", "#7c88a8", "#8a5c24"] as const);
  const end = lit ? ([0.1, 1.34, 0] as const) : ([0.3, 1.62, 0] as const);
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      { shape: "ball", bone: "", paint: body, at: [0, 0.58, 0], size: [0.58, 0.58, 0.58] },
      { shape: "ball", bone: "", paint: shine, at: [-0.24, 0.84, 0.32], size: [0.14, 0.14, 0.1] },
      {
        ...{ shape: "tube", bone: "", paint: neck },
        ...{ from: [0, 1.06, 0], to: [0, 1.24, 0], width: [0.22, 0.2] },
      },
      {
        ...{ shape: "limb", bone: "", paint: "#efe0b8" },
        ...{ from: [0, 1.22, 0], to: end, width: [0.06, 0.05] },
      },
      ...(lit
        ? [
            {
              shape: "ball" as const,
              bone: "",
              paint: "#ffb040" as const,
              at: end,
              size: [0.17, 0.17, 0.17] as const,
            },
            {
              shape: "ball" as const,
              bone: "",
              paint: "#fff8d0" as const,
              at: [0.1, 1.42, 0.04] as const,
              size: [0.1, 0.12, 0.1] as const,
            },
          ]
        : []),
    ],
  };
}

/** Sackcloth, buttons and a few stitches. `needles`: how many are still in its cushion; whatever has been used sticks in it. */
function doll(needles: 1 | 2): ThingDef {
  const [cloth, seam] = needles === 2 ? (["#c89c5c", "#8a5c30"] as const) : (["#b08850", "#74492a"] as const);
  const limb = (paint: Colour, from: Vec, to: Vec, width: readonly [number, number]) =>
    ({ shape: "limb", bone: "", paint, from, to, width }) as const;
  const ball = (paint: Colour, at: Vec, wide: number) =>
    ({ shape: "ball", bone: "", paint, at, size: [wide, wide, wide * 0.7] }) as const;
  const pin = (from: Vec, to: Vec) => [limb("#e8ecf4", from, to, [0.035, 0.02]), ball("#e0304c", from, 0.11)];
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      { shape: "tube", bone: "", paint: "#5c4a3c", from: [0, 0, 0], to: [0, 0.16, 0], width: [0.56, 0.48] },
      limb(cloth, [-0.17, 0.18, 0], [-0.12, 0.62, 0], [0.13, 0.15]),
      limb(cloth, [0.17, 0.18, 0], [0.12, 0.62, 0], [0.13, 0.15]),
      limb(cloth, [0, 0.58, 0], [0, 0.98, 0], [0.31, 0.25]),
      limb(cloth, [-0.2, 0.96, 0], [-0.6, 1.12, 0.06], [0.12, 0.1]),
      limb(cloth, [0.2, 0.96, 0], [0.6, 1.12, 0.06], [0.12, 0.1]),
      { shape: "ball", bone: "", paint: cloth, at: [0, 1.42, 0], size: [0.38, 0.36, 0.33] },
      // One button is larger than the other
      ball("#26201c", [-0.14, 1.48, 0.29], 0.1),
      ball("#7c1f2c", [0.15, 1.46, 0.29], 0.075),
      limb(seam, [-0.14, 1.27, 0.31], [0.14, 1.29, 0.31], [0.025, 0.025]),
      ...[-0.08, 0, 0.08].map((x) => limb(seam, [x, 1.23, 0.32], [x, 1.33, 0.32], [0.016, 0.016])),
      limb(seam, [0, 0.62, 0.3], [0, 1.02, 0.25], [0.022, 0.022]),
      ball("#d83a4e", [-0.1, 0.92, 0.24], 0.1),
      ...[-0.16, 0, 0.16].map((x) => limb("#3c2a4c", [x / 2, 1.72, 0], [x, 1.96, -0.03], [0.05, 0.02])),
      ...pin([0.52, 1.36, 0.34], [0.12, 0.98, 0.2]),
      ...(needles === 1
        ? [...pin([-0.5, 1.02, 0.42], [-0.1, 0.88, 0.22]), ...pin([0.42, 0.52, 0.42], [0.08, 0.72, 0.24])]
        : []),
    ],
  };
}

/** The larger, the more has stuck to it on the way. */
function snowball(size: 1 | 2 | 3): ThingDef {
  const wide = [0.46, 0.64, 0.88][size - 1] ?? 0.46;
  const lump = (paint: Colour, at: Vec, part: number) => ({
    ...{ shape: "ball" as const, bone: "", paint },
    ...{ at: [at[0] * wide, wide + at[1] * wide, at[2] * wide] as const },
    size: [part * wide, part * wide, part * wide] as const,
  });
  const twig = (from: Vec, to: Vec) => ({
    ...{ shape: "limb" as const, bone: "", paint: "#6c4a2c" as const, width: [0.05, 0.02] as const },
    ...{ from: [from[0] * wide, wide + from[1] * wide, from[2] * wide] as const },
    to: [to[0] * wide, wide + to[1] * wide, to[2] * wide] as const,
  });
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      lump("#dbe9fb", [0, 0, 0], 1),
      lump("#ffffff", [-0.45, 0.5, 0.4], 0.45),
      lump("#9dbbe4", [0.5, -0.3, 0.5], 0.52),
      lump("#b8d0f0", [0.35, 0.6, -0.3], 0.5),
      ...(size > 1
        ? [twig([0.5, 0.4, 0.6], [1.05, 0.95, 0.8]), lump("#6c7484", [-0.5, -0.1, 0.8], 0.16)]
        : []),
      ...(size > 2
        ? [
            twig([-0.7, 0.3, 0.4], [-1.15, 0.75, 0.5]),
            lump("#6c7484", [0.15, 0.25, 0.96], 0.12),
            lump("#5c8c4c", [0.6, 0.1, 0.72], 0.16),
          ]
        : []),
    ],
  };
}

/** Curled up like a cat, its head on its paws. The more awake it is, the higher its head and the wider its eyes. */
function dragon(awake: 0 | 1 | 2): ThingDef {
  const [skin, dark, belly] = ["#2f8c5c", "#1f5c48", "#e8c878"] as const;
  const lift = awake * 0.14;
  const ball = (paint: Colour, at: Vec, size: Vec) => ({ shape: "ball", bone: "", paint, at, size }) as const;
  const limb = (paint: Colour, from: Vec, to: Vec, width: readonly [number, number]) =>
    ({ shape: "limb", bone: "", paint, from, to, width }) as const;
  const eye = (way: -1 | 1, open: boolean) =>
    open
      ? [
          ball("#ffd23c", [way * 0.17, 0.5 + lift, 0.74], [0.1, 0.11, 0.07]),
          ball("#241408", [way * 0.17, 0.5 + lift, 0.8], [0.03, 0.09, 0.03]),
        ]
      : [limb("#143c30", [way * 0.08, 0.5 + lift, 0.79], [way * 0.26, 0.48 + lift, 0.74], [0.03, 0.03])];
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      ball(skin, [0, 0.42, -0.18], [0.72, 0.46, 0.54]),
      ball(belly, [0, 0.26, 0.12], [0.5, 0.24, 0.34]),
      // The tail around it
      limb(skin, [0.55, 0.22, -0.4], [0.9, 0.16, 0.1], [0.2, 0.15]),
      limb(skin, [0.9, 0.16, 0.1], [0.62, 0.13, 0.62], [0.15, 0.1]),
      ball("#e06a3c", [0.52, 0.16, 0.7], [0.15, 0.08, 0.13]),
      // Along its back
      ...[-0.5, -0.25, 0, 0.25, 0.5].map((x) =>
        limb(
          "#e06a3c",
          [x, 0.78 - Math.abs(x) * 0.3, -0.2],
          [x, 1.06 - Math.abs(x) * 0.5, -0.28],
          [0.1, 0.02],
        ),
      ),
      // Folded wings, a little open once it is about to get up
      ...[-1, 1].map((way) =>
        limb(dark, [way * 0.3, 0.78, -0.1], [way * (0.86 + lift), 0.5 + 2 * lift, -0.42], [0.2, 0.06]),
      ),
      limb(skin, [0, 0.4, 0.1], [0, 0.4 + lift, 0.5], [0.26, 0.24]),
      ball(skin, [0, 0.42 + lift, 0.56], [0.32, 0.25, 0.28]),
      ball(skin, [0, 0.32 + lift, 0.82], [0.22, 0.15, 0.2]),
      ...[-1, 1].flatMap((way) => [
        ball("#143c30", [way * 0.09, 0.38 + lift, 0.99], [0.035, 0.03, 0.03]),
        limb(belly, [way * 0.18, 0.62 + lift, 0.46], [way * 0.34, 0.92 + lift, 0.24], [0.07, 0.02]),
        ball(dark, [way * 0.34, 0.1, 0.62], [0.17, 0.1, 0.2]),
      ]),
      ...eye(-1, awake === 2),
      ...eye(1, awake >= 1),
      // Hot already
      ...(awake === 2
        ? [
            ball("#ff8a3c", [-0.12, 0.42 + lift, 1.12], [0.07, 0.07, 0.07]),
            ball("#ffc85c", [0.12, 0.5 + lift, 1.14], [0.06, 0.06, 0.06]),
          ]
        : []),
    ],
  };
}

/** Striped, on two wheels, and pointing at the sky. The balls beside it say how many charges are left. */
function cannon(charges: 0 | 1 | 2): ThingDef {
  const [red, cream, brass] = ["#cc3a3a", "#f8ecd0", "#e0ac3c"] as const;
  const limb = (paint: Colour, from: Vec, to: Vec, width: readonly [number, number]) =>
    ({ shape: "limb", bone: "", paint, from, to, width }) as const;
  const ball = (paint: Colour, at: Vec, size: number) =>
    ({ shape: "ball", bone: "", paint, at, size: [size, size, size] }) as const;
  // From the breech to the mouth. Empty, it hangs its head
  const [low, high]: [Vec, Vec] =
    charges > 0
      ? [
          [-0.42, 0.5, 0],
          [0.62, 1.5, 0],
        ]
      : [
          [-0.5, 0.78, 0],
          [0.82, 0.62, 0],
        ];
  const on = (part: number): Vec => [
    low[0] + (high[0] - low[0]) * part,
    low[1] + (high[1] - low[1]) * part,
    0,
  ];
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      ball(brass, low, 0.36),
      ...[0, 1, 2, 3].map((band) =>
        limb(band % 2 ? cream : red, on(band / 4), on((band + 1) / 4), [
          0.36 + band * 0.02,
          0.38 + band * 0.02,
        ]),
      ),
      limb(brass, on(0.97), on(1.06), [0.48, 0.48]),
      limb("#2c1c20", on(1.05), on(1.08), [0.36, 0.36]),
      ...[-1, 1].flatMap((side) => [
        limb("#8a4a2c", [0, 0.46, side * 0.42], [0, 0.46, side * 0.56], [0.46, 0.46]),
        limb(brass, [0, 0.46, side * 0.55], [0, 0.46, side * 0.62], [0.16, 0.14]),
      ]),
      ...Array.from({ length: charges }, (_, index) => ball(brass, [-0.8, 0.17, index * 0.42 - 0.2], 0.17)),
    ],
  };
}

/** A mouth on a stalk. Hungry it gapes, chewing its cheeks are full, and in between it licks its lips. */
function snapjaw(mood: "hungry" | "full" | "peckish"): ThingDef {
  const [leaf, skin, throat] = ["#3c8c3c", "#7cc04c", "#d8385c"] as const;
  const limb = (paint: Colour, from: Vec, to: Vec, width: readonly [number, number]) =>
    ({ shape: "limb", bone: "", paint, from, to, width }) as const;
  const ball = (paint: Colour, at: Vec, size: Vec) => ({ shape: "ball", bone: "", paint, at, size }) as const;
  const gape = { hungry: 0.34, peckish: 0.1, full: 0 }[mood];
  const wide = mood === "full" ? 0.62 : 0.52;
  const up = 1.24;
  const teeth = [-0.34, -0.12, 0.12, 0.34];
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      // Leaves on the ground
      ...[0, 1, 2, 3, 4].map((index) => {
        const angle = (index * 2 * Math.PI) / 5;
        const [x, z] = [Math.cos(angle), Math.sin(angle)];
        return limb(leaf, [x * 0.12, 0.12, z * 0.12], [x * 0.84, 0.2, z * 0.84], [0.2, 0.04]);
      }),
      limb(leaf, [0, 0, -0.1], [0.12, 0.55, -0.26], [0.16, 0.13]),
      limb(leaf, [0.12, 0.55, -0.26], [0, up - 0.1, -0.1], [0.13, 0.15]),
      ball(skin, [0, up + gape * 0.9, 0.05], [wide, 0.34, 0.56]),
      ball(skin, [0, up - gape * 0.6 - 0.14, 0.1], [wide, 0.24, 0.52]),
      // Spots, as on a toadstool
      ball("#f0e46c", [-0.24, up + gape * 0.9 + 0.26, 0.1], [0.12, 0.08, 0.12]),
      ball("#f0e46c", [0.2, up + gape * 0.9 + 0.29, -0.08], [0.14, 0.08, 0.14]),
      ball("#f0e46c", [0.3, up + gape * 0.9 + 0.17, 0.3], [0.09, 0.08, 0.09]),
      ...(mood === "hungry"
        ? [
            ball(throat, [0, up + 0.04, 0.12], [0.44, 0.26, 0.44]),
            ...teeth.flatMap((x) => [
              limb("#fffbe8", [x, up + 0.2, 0.52], [x, up + 0.02, 0.56], [0.07, 0.01]),
              limb("#fffbe8", [x, up - 0.22, 0.54], [x, up - 0.06, 0.58], [0.06, 0.01]),
            ]),
          ]
        : [limb("#2c5c24", [-0.42, up - 0.06, 0.46], [0.42, up - 0.06, 0.46], [0.05, 0.05])]),
      // Somebody's boot, and what it thinks of it
      ...(mood === "full"
        ? [
            ball(skin, [-0.48, up - 0.02, 0.16], [0.26, 0.24, 0.26]),
            ball(skin, [0.48, up - 0.02, 0.16], [0.26, 0.24, 0.26]),
            limb("#5a3a2c", [0.1, up - 0.06, 0.52], [0.14, up - 0.1, 0.84], [0.11, 0.1]),
            limb("#5a3a2c", [0.14, up - 0.1, 0.84], [0.16, up + 0.1, 0.88], [0.1, 0.09]),
          ]
        : []),
      ...(mood === "peckish"
        ? [
            limb(throat, [0.1, up - 0.06, 0.5], [0.2, up - 0.16, 0.74], [0.12, 0.1]),
            ball(throat, [0.22, up - 0.2, 0.76], [0.11, 0.1, 0.08]),
          ]
        : []),
    ],
  };
}

/** Two faces on top of each other, and wings. Round for whoever begins on the left, square for the others, as their feet are. */
function totem(side: "attacker" | "defender" | null): ThingDef {
  const [wood, face, glow] = {
    none: ["#7c7468", "#a49a8a", "#3a3630"] as const,
    attacker: ["#1f6f78", "#f0c050", "#fff6c0"] as const,
    defender: ["#8c2f3c", "#f0a050", "#ffe0a0"] as const,
  }[side ?? "none"];
  const box = (paint: Colour, at: Vec, size: Vec) => ({ shape: "box", bone: "", paint, at, size }) as const;
  const tube = (paint: Colour, low: number, high: number, wide: number) =>
    ({ shape: "tube", bone: "", paint, from: [0, low, 0], to: [0, high, 0], width: [wide, wide] }) as const;
  const block = (paint: Colour, low: number, high: number, wide: number) =>
    side === "defender"
      ? box(paint, [0, (low + high) / 2, 0], [wide * 0.9, (high - low) / 2, wide * 0.9])
      : tube(paint, low, high, wide);
  const eyes = (height: number, wide: number) =>
    [-1, 1].map((way) => ({
      ...{ shape: "ball" as const, bone: "", paint: glow },
      ...{ at: [way * wide, height, 0.35] as const, size: [0.09, 0.1, 0.06] as const },
    }));
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      block("#54483c", 0, 0.16, 0.56),
      block(wood, 0.16, 0.92, 0.38),
      box(face, [0, 0.36, 0.34], [0.2, 0.06, 0.06]),
      ...eyes(0.68, 0.15),
      box(face, [0, 0.54, 0.38], [0.05, 0.1, 0.07]),
      block(face, 0.92, 1.02, 0.42),
      block(wood, 1.02, 1.74, 0.34),
      ...eyes(1.5, 0.13),
      { shape: "limb", bone: "", paint: face, from: [0, 1.38, 0.3], to: [0, 1.24, 0.62], width: [0.1, 0.02] },
      // Spread once it has somebody to serve
      ...[-1, 1].map((way) => ({
        ...{ shape: "limb" as const, bone: "", paint: face, width: [0.14, 0.06] as const },
        ...{ from: [way * 0.3, 1.36, 0] as const, to: [way * 0.86, side ? 1.72 : 1.02, 0] as const },
      })),
      block(face, 1.74, 1.84, 0.38),
    ],
  };
}

/** A bronze disc between two posts. A tassel for each stroke that is left, and in the end it hangs down on one side. */
function gong(strokes: number): ThingDef {
  const limb = (paint: Colour, from: Vec, to: Vec, width: readonly [number, number]) =>
    ({ shape: "limb", bone: "", paint, from, to, width }) as const;
  const disc = (paint: Colour, wide: number, deep: number, [x, y]: readonly [number, number]) =>
    ({ shape: "tube", bone: "", paint, from: [x, y, -deep], to: [x, y, deep], width: [wide, wide] }) as const;
  const middle = strokes > 0 ? ([0, 1.02] as const) : ([0.16, 0.72] as const);
  const [x, y] = middle;
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      ...[-0.86, 0.86].flatMap((side) => [
        limb("#a83232", [side, 0, 0], [side, 1.95, 0], [0.11, 0.09]),
        limb("#5a3a2c", [side, 0.06, -0.36], [side, 0.06, 0.36], [0.1, 0.1]),
      ]),
      limb("#a83232", [-1.08, 1.86, 0], [1.08, 1.86, 0], [0.09, 0.09]),
      limb("#efe6d0", [-0.42, 1.86, 0], [x - 0.42, y + 0.36, 0], [0.025, 0.025]),
      ...(strokes > 0 ? [limb("#efe6d0", [0.42, 1.86, 0], [x + 0.42, y + 0.36, 0], [0.025, 0.025])] : []),
      disc(strokes > 0 ? GOLD : "#8a7440", 0.62, 0.05, middle),
      disc(strokes > 0 ? "#f0cc74" : "#6b5a34", 0.44, 0.07, middle),
      disc(strokes > 0 ? GOLD : "#4a3f28", 0.17, 0.11, middle),
      ...[-1, 1]
        .slice(0, strokes)
        .flatMap((side) => [
          limb("#ffe14d", [side * 0.98, 1.84, 0], [side * 0.98, 1.5, 0], [0.05, 0.05]),
          limb("#d8352b", [side * 0.98, 1.54, 0], [side * 0.98, 1.16, 0], [0.07, 0.13]),
        ]),
    ],
  };
}

/** What a clan would hate to lose: a horned skull on a pole, with a green cloth and a golden hem. */
function clanColours(): ThingDef {
  const limb = (paint: Colour, from: Vec, to: Vec, width: readonly [number, number]) =>
    ({ shape: "limb", bone: "", paint, from, to, width }) as const;
  const ball = (paint: Colour, at: Vec, size: Vec) => ({ shape: "ball", bone: "", paint, at, size }) as const;
  const cloth = (paint: Colour, wide: number, low: number, deep: number) =>
    ({
      ...({ shape: "plate", bone: "", paint } as const),
      points: [
        [-wide, 2.1, deep],
        [wide, 2.1, deep],
        [wide, low, deep + 0.08],
        [0, low - 0.28, deep + 0.1],
        [-wide, low, deep + 0.08],
      ],
    }) as const;
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      { shape: "tube", bone: "", paint: "#6d6a70", from: [0, 0, 0], to: [0, 0.18, 0], width: [0.46, 0.36] },
      limb("#5a3a2c", [0, 0.1, 0], [0, 2.4, 0], [0.08, 0.07]),
      limb("#5a3a2c", [-0.52, 2.12, 0.04], [0.52, 2.12, 0.04], [0.06, 0.06]),
      cloth(GOLD, 0.48, 0.98, 0.08),
      cloth("#2f8f4e", 0.41, 1.08, 0.1),
      { shape: "ball", bone: "", paint: "#efe6d0", at: [0, 2.55, 0.02], size: [0.22, 0.2, 0.2] },
      { shape: "ball", bone: "", paint: "#efe6d0", at: [0, 2.4, 0.12], size: [0.13, 0.11, 0.13] },
      ...[-1, 1].flatMap((side) => [
        limb("#d8c9a0", [side * 0.16, 2.62, 0], [side * 0.42, 2.72, 0], [0.08, 0.06]),
        limb("#d8c9a0", [side * 0.42, 2.72, 0], [side * 0.5, 3, 0.04], [0.06, 0.01]),
        ball("#2a1f1f", [side * 0.085, 2.55, 0.2], [0.05, 0.055, 0.03]),
      ]),
    ],
  };
}

/** Two wings of boards with iron bands between stone posts, across the way. With each blow boards are missing, and it leans. */
function gate(blows: number): ThingDef {
  const limb = (paint: Colour, from: Vec, to: Vec, wide: number) =>
    ({ shape: "limb", bone: "", paint, from, to, width: [wide, wide] }) as const;
  // The outer ones hold on longest
  const lost = blows > 2 ? [] : blows > 1 ? [3] : [2, 3, 5];
  const boards = [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].flatMap((z, index) => {
    const paint = index % 2 === 0 ? ("#8c5c34" as const) : ("#74492a" as const);
    if (lost.includes(index)) return [limb(paint, [0, 0, z], [0.05, 0.42 + 0.08 * index, z], 0.13)];
    const lean = blows > 2 ? 0 : (3 - blows) * 0.05 * (index % 2 === 0 ? 1 : -1);
    return [limb(paint, [0, 0, z], [lean, 1.62, z], 0.13)];
  });
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      ...boards,
      ...[-0.84, 0.84].flatMap((z) => [
        limb("#7d7a84", [0, 0, z], [0, 1.9, z], 0.2),
        limb("#625f68", [0, 1.86, z], [0, 2, z], 0.25),
      ]),
      limb("#5a3a2c", [0, 1.78, -0.84], [0, 1.78, 0.84], 0.12),
      limb("#4a4d55", [-0.13, 0.42, -0.74], [-0.13, 0.42, blows > 1 ? 0.74 : -0.1], 0.05),
      limb("#4a4d55", [0.13, 0.42, -0.74], [0.13, 0.42, blows > 1 ? 0.74 : -0.1], 0.05),
      limb("#4a4d55", [-0.13, 1.24, blows > 2 ? -0.74 : 0.2], [-0.13, 1.24, 0.74], 0.05),
      limb("#4a4d55", [0.13, 1.24, blows > 2 ? -0.74 : 0.2], [0.13, 1.24, 0.74], 0.05),
    ],
  };
}

/** A leaning rock of iron, with a ring of light around it for each time it still answers. */
/** A box of boards with iron around it, on four wheels and full of ore. The right side goes ahead. */
function mineCart(): ThingDef {
  const tube = (from: Vec, to: Vec, paint: Colour, wide: number) => ({
    ...{ shape: "limb" as const, bone: "", paint, from, to, width: [wide, wide] as const },
  });
  const wheels = [-0.36, 0.36].flatMap((x) =>
    [-0.3, 0.3].flatMap((z) => [
      tube([x, 0.24, z - 0.05], [x, 0.24, z + 0.05], "#4a4d55", 0.2),
      tube([x, 0.24, z - 0.07], [x, 0.24, z + 0.07], "#c8963c", 0.07),
    ]),
  );
  // Wider at the top
  const posts = [-1, 1].flatMap((x) =>
    [-1, 1].map((z) => tube([x * 0.46, 0.38, z * 0.3], [x * 0.62, 1.04, z * 0.43], "#8a919c", 0.055)),
  );
  const rim = [
    tube([-0.62, 1.04, -0.43], [0.62, 1.04, -0.43], "#9aa2ae", 0.055),
    tube([-0.62, 1.04, 0.43], [0.62, 1.04, 0.43], "#9aa2ae", 0.055),
    tube([-0.62, 1.04, -0.43], [-0.62, 1.04, 0.43], "#9aa2ae", 0.055),
    tube([0.62, 1.04, -0.43], [0.62, 1.04, 0.43], "#9aa2ae", 0.055),
  ];
  const ore = [
    [-0.34, 1.04, -0.14, 0.24, "#6d6a72"],
    [0.02, 1.12, 0.1, 0.28, "#7d7a84"],
    [0.36, 1.05, -0.1, 0.23, "#625f68"],
    [-0.16, 1.24, 0.04, 0.13, "#ffc93c"],
    [0.24, 1.25, -0.02, 0.12, "#5ad0ff"],
  ] as const;
  return {
    ...{ shines: true, turn: 0, wheels: true },
    extra: [
      { shape: "box", bone: "", paint: "#8c5c34", at: [0, 0.56, 0], size: [0.5, 0.2, 0.34] },
      { shape: "box", bone: "", paint: "#a06c3e", at: [0, 0.86, 0], size: [0.57, 0.16, 0.4] },
      { shape: "box", bone: "", paint: "#4a4d55", at: [0, 0.34, 0], size: [0.52, 0.05, 0.24] },
      ...wheels,
      ...posts,
      ...rim,
      ...ore.map(([x, y, z, size, paint]) => ({
        ...{ shape: "ball" as const, bone: "", paint, at: [x, y, z] as const },
        size: [size, size, size] as const,
      })),
    ],
  };
}

/** A wheel of stone with a capstan on it. `turns`: a lamp for each that is left. Stuck, its bars hang down. */
/** Looks to the right: a big round glass in brass on three legs. */
function sunLamp(turn: number): ThingDef {
  const barrel = (paint: Colour, from: number, to: number, width: readonly [number, number]) =>
    ({ shape: "tube", bone: "", paint, from: [from, 1.05, 0], to: [to, 1.05, 0], width }) as const;
  return {
    ...{ shines: true, turn },
    extra: [
      ...[0, 1, 2].map((index) => {
        const angle = (index * 2 * Math.PI) / 3 + Math.PI;
        return {
          ...{ shape: "limb" as const, bone: "", paint: "#5a3a2c" as const, width: [0.1, 0.07] as const },
          ...{ from: [0, 0.82, 0] as const, to: [0.6 * Math.cos(angle), 0, 0.6 * Math.sin(angle)] as const },
        };
      }),
      barrel("#8a6a30", -0.52, -0.34, [0.2, 0.36]),
      barrel(GOLD, -0.34, 0.3, [0.36, 0.44]),
      barrel("#f0cc74", 0.3, 0.4, [0.5, 0.5]),
      barrel("#fff6cc", 0.4, 0.44, [0.41, 0.41]),
    ],
  };
}

/** Both of its sides throw the light back, and one glance shows which way it stands. */
function mirror(turn: number): ThingDef {
  const box = (paint: Colour, at: Vec, size: Vec) => ({ shape: "box", bone: "", paint, at, size }) as const;
  return {
    ...{ shines: true, turn },
    extra: [
      box("#5a3a2c", [0, 0.06, 0], [0.42, 0.06, 0.3]),
      box("#8a6a30", [0, 0.26, 0], [0.08, 0.2, 0.08]),
      box(GOLD, [0, 1.12, 0], [0.8, 0.74, 0.05]),
      box("#dff2ff", [0, 1.12, 0], [0.7, 0.64, 0.07]),
      ...[-0.8, 0.8].map((side) => ({
        ...{ shape: "ball" as const, bone: "", paint: "#f0cc74" as const },
        ...{ at: [side, 1.9, 0] as const, size: [0.1, 0.1, 0.1] as const },
      })),
    ],
  };
}

function turntable(turns: number): ThingDef {
  const bars = [0, 1, 2, 3].map((index) => {
    const angle = (index * Math.PI) / 2 + 0.4;
    const [x, z] = [Math.cos(angle), Math.sin(angle)];
    const end = turns > 0 ? 1.02 : 0.42 + 0.3 * (index % 2);
    return {
      ...{ shape: "limb" as const, bone: "", paint: "#8a5a34" as const, width: [0.09, 0.07] as const },
      ...{ from: [x * 0.12, 1, z * 0.12] as const, to: [x * 0.86, end, z * 0.86] as const },
    };
  });
  const teeth = Array.from({ length: 8 }, (_, index) => {
    const angle = (index * Math.PI) / 4;
    return {
      ...{ shape: "ball" as const, bone: "", paint: "#c8963c" as const, size: [0.13, 0.1, 0.13] as const },
      at: [Math.cos(angle) * 0.8, 0.12, Math.sin(angle) * 0.8] as const,
    };
  });
  const lamps = Array.from({ length: turns }, (_, index) => ({
    ...{ shape: "ball" as const, bone: "", paint: "#8ff0d0" as const, size: [0.15, 0.15, 0.15] as const },
    at: [0, 1.3 + index * 0.28, 0] as const,
  }));
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      { shape: "tube", bone: "", paint: "#77716c", from: [0, 0, 0], to: [0, 0.14, 0], width: [0.84, 0.8] },
      { shape: "tube", bone: "", paint: "#9a938c", from: [0, 0.14, 0], to: [0, 0.24, 0], width: [0.66, 0.6] },
      { shape: "tube", bone: "", paint: "#6a4326", from: [0, 0.24, 0], to: [0, 1.2, 0], width: [0.24, 0.19] },
      { shape: "tube", bone: "", paint: "#c8963c", from: [0, 0.9, 0], to: [0, 1.1, 0], width: [0.28, 0.28] },
      ...teeth,
      ...bars,
      ...lamps,
    ],
  };
}

function lodestone(calls: number): ThingDef {
  const [stone, side] = calls > 0 ? (["#4a4f63", "#5d6480"] as const) : (["#55534f", "#64615c"] as const);
  const ring = (height: number, wide: number): NonNullable<ThingDef["extra"]>[number] => ({
    ...{ shape: "tube", bone: "", paint: "#6fe0ff", width: [wide, wide] },
    ...{ from: [0.02, height, 0], to: [0.04, height + 0.1, 0] },
  });
  return {
    ...{ shines: true, turn: 0 },
    extra: [
      { shape: "limb", bone: "", paint: stone, from: [0, 0, 0], to: [0.06, 1.7, 0], width: [0.5, 0.3] },
      {
        shape: "limb",
        bone: "",
        paint: side,
        from: [-0.36, 0, 0.2],
        to: [-0.2, 0.8, 0.12],
        width: [0.24, 0.12],
      },
      {
        shape: "limb",
        bone: "",
        paint: side,
        from: [0.36, 0, -0.22],
        to: [0.3, 0.6, -0.14],
        width: [0.22, 0.12],
      },
      // Red and light at the top, like every magnet
      {
        shape: "limb",
        bone: "",
        paint: calls > 0 ? "#d8352b" : "#7a5a54",
        from: [0.06, 1.62, 0],
        to: [-0.34, 2, 0],
        width: [0.2, 0.15],
      },
      {
        shape: "limb",
        bone: "",
        paint: calls > 0 ? "#efe6d0" : "#8c867a",
        from: [0.06, 1.62, 0],
        to: [0.46, 2, 0],
        width: [0.2, 0.15],
      },
      ...[ring(0.55, 0.5), ring(1.05, 0.43)].slice(0, calls),
    ],
  };
}

export const models: ModelsLook = {
  kit: "kit.bin",
  moves: {
    idle: { clip: "Idle" },
    move: { clip: "Running_A" },
    strike: { clip: "1H_Melee_Attack_Slice_Diagonal", hit: 0.42 },
    kick: { clip: "Unarmed_Melee_Attack_Kick", hit: 0.4 },
    hurt: { clip: "Hit_A" },
    fall: { clip: "Death_A" },
    win: { clip: "Cheer" },
    lose: { clip: "Blocking" },
  },
  figures: finer({
    ...shaped({ ...figures, ...unlocked }),
    ...fusedLooks({ ...figures, ...unlocked }),
    ...leaders,
    ...summoned,
    ...robberLooks,
  }),
  flying,
  obstacles: {
    barrel: { thing: "keg", size: 0.8, shines: true, paint: [["#92513d", "#c0392b"]] },
    wall: { thing: "wall_half", size: [0.92, 0.42], turn: 90 },
    // Two rows of pointed logs, so that it looks like a wall from its narrow side as well
    palisade: {
      turn: 0,
      extra: [
        ...[-0.7, -0.42, -0.14, 0.14, 0.42, 0.7].flatMap((z, index) => {
          const paint = index % 2 === 0 ? ("#b07a4a" as const) : ("#96643c" as const);
          return [-0.24, 0.02, 0.27].map((x, row) => {
            const high = 1.05 + ((index + row) % 3) * 0.13;
            return {
              ...{ shape: "limb" as const, bone: "", paint },
              ...{ from: [x, 0, z] as const, to: [x, high, z] as const, width: [0.17, 0.13] as const },
            };
          });
        }),
        ...[-0.4, 0.42].flatMap((x) =>
          [0.35, 0.85].map((up) => ({
            ...{ shape: "limb" as const, bone: "", paint: "#5a3a2c" as const, width: [0.06, 0.06] as const },
            ...{ from: [x, up, -0.8] as const, to: [x, up, 0.8] as const },
          })),
        ),
      ],
    },
    crates: { thing: "crates_stacked", size: 0.7, shines: true },
    // A stump of a post with a long handle and a red knob
    "spike-lever": {
      ...{ thing: "box_small", size: [0.5, 0.35], turn: 20, shines: true },
      extra: [
        {
          shape: "limb",
          bone: "",
          paint: "#98a4aa",
          from: [0, 0.3, 0],
          to: [0.55, 1.35, 0],
          width: [0.09, 0.07],
        },
        { shape: "ball", bone: "", paint: "#c0392b", at: [0.6, 1.45, 0], size: [0.19, 0.19, 0.19] },
        {
          shape: "tube",
          bone: "",
          paint: "#737c81",
          from: [0, 0.3, -0.24],
          to: [0, 0.3, 0.24],
          width: [0.2, 0.2],
        },
      ],
    },
    "clan-colours": clanColours(),
    "oak-gate": gate(3),
    "oak-gate-cracked": gate(2),
    "oak-gate-splintered": gate(1),
    pillar: { thing: "pillar", size: [0.72, 0.6] },
    // Broken out of the ground, too close to squeeze through, and low enough to see who stands behind it
    rocks: { thing: "rubble_large", size: [0.5, 0.42] },
    // A thick post with spikes to all sides, three rows of them: dangerous from wherever one comes
    "thorn-post": {
      shines: true,
      turn: 0,
      extra: [
        { shape: "limb", bone: "", paint: "#5a3a2c", from: [0, 0, 0], to: [0, 1.5, 0], width: [0.3, 0.24] },
        { shape: "tube", bone: "", paint: "#737c81", from: [0, 1.4, 0], to: [0, 1.52, 0], width: [0.3, 0.3] },
        ...[0.4, 0.8, 1.2].flatMap((up, row) =>
          [0, 1, 2, 3, 4, 5].map((index) => {
            const angle = ((index + row / 2) * Math.PI) / 3;
            const [x, z] = [Math.cos(angle), Math.sin(angle)];
            return {
              ...{
                shape: "limb" as const,
                bone: "",
                paint: "#d0d8db" as const,
                width: [0.08, 0.01] as const,
              },
              ...{ from: [x * 0.22, up, z * 0.22] as const, to: [x * 0.66, up + 0.08, z * 0.66] as const },
            };
          }),
        ),
      ],
    },
    ballista: ballista(2),
    "ballista-last": ballista(1),
    "ballista-empty": ballista(0),
    // A pole with a golden point and a long cloth that is torn below
    "war-banner": {
      ...{ shines: true, turn: 0 },
      extra: [
        { shape: "tube", bone: "", paint: "#6d6a70", from: [0, 0, 0], to: [0, 0.16, 0], width: [0.42, 0.34] },
        {
          shape: "limb",
          bone: "",
          paint: "#6b4a33",
          from: [0, 0.1, 0],
          to: [0, 2.75, 0],
          width: [0.07, 0.06],
        },
        { shape: "limb", bone: "", paint: GOLD, from: [0, 2.72, 0], to: [0, 3.08, 0], width: [0.13, 0.01] },
        {
          ...{ shape: "limb", bone: "", paint: "#6b4a33", width: [0.05, 0.05] },
          ...{ from: [-0.55, 2.55, 0.06], to: [0.55, 2.55, 0.06] },
        },
        {
          ...{ shape: "plate", bone: "", paint: "#c0392b" },
          points: [
            ...([
              [-0.5, 2.54, 0.09],
              [0.5, 2.54, 0.09],
              [0.48, 1.05, 0.2],
              [0, 1.38, 0.17],
              [-0.48, 1.05, 0.2],
            ] as const),
          ],
        },
        { shape: "ball", bone: "", paint: "#ffd95c", at: [0, 2.02, 0.15], size: [0.22, 0.22, 0.03] },
        ...[0, 1, 2, 3].map((index) => {
          const [x, y] = [Math.cos((index * Math.PI) / 4) * 0.36, Math.sin((index * Math.PI) / 4) * 0.36];
          return {
            ...{
              shape: "limb" as const,
              bone: "",
              paint: "#ffd95c" as const,
              width: [0.035, 0.035] as const,
            },
            ...{ from: [-x, 2.02 - y, 0.15] as const, to: [x, 2.02 + y, 0.15] as const },
          };
        }),
      ],
    },
    // A bent trunk under a round crown of blossoms, with fruits that shine
    "heal-tree": {
      ...{ shines: true, turn: 0 },
      extra: [
        { shape: "limb", bone: "", paint: "#6b4a33", from: [0, 0, 0], to: [0.1, 0.9, 0], width: [0.2, 0.14] },
        {
          shape: "limb",
          bone: "",
          paint: "#6b4a33",
          from: [0.1, 0.85, 0],
          to: [-0.02, 1.6, 0],
          width: [0.14, 0.1],
        },
        ...(
          [
            [0, 1.95, 0, 0.62],
            [0.42, 1.68, 0.16, 0.42],
            [-0.44, 1.7, 0.1, 0.42],
            [0.05, 1.66, -0.42, 0.44],
            [0, 1.62, 0.42, 0.38],
          ] as const
        ).map(([x, y, z, size], index) => ({
          ...{ shape: "ball" as const, bone: "" },
          paint: index % 2 === 0 ? ("#f29ac0" as const) : ("#ffc2dc" as const),
          ...{ at: [x, y, z] as const, size: [size, size * 0.82, size] as const },
        })),
        ...(
          [
            [0.5, 1.36, 0.42],
            [-0.52, 1.4, 0.36],
            [0.1, 1.3, 0.72],
            [-0.2, 1.34, -0.66],
            [0.62, 1.42, -0.24],
          ] as const
        ).map((at) => ({
          ...{ shape: "ball" as const, bone: "", paint: "#c8ff8a" as const },
          ...{ at, size: [0.1, 0.12, 0.1] as const },
        })),
      ],
    },
    // Not quite round, with a band that shows that it rolls
    boulder: {
      turn: 0,
      extra: [
        { shape: "ball", bone: "", paint: "#8f8a84", at: [0, 0.62, 0], size: [0.64, 0.62, 0.64] },
        { shape: "ball", bone: "", paint: "#a39d94", at: [0.12, 0.74, 0.1], size: [0.52, 0.5, 0.54] },
        { shape: "ball", bone: "", paint: "#7a756f", at: [-0.2, 0.5, -0.16], size: [0.46, 0.44, 0.46] },
        ...[0, 1, 2, 3, 4, 5].map((index) => {
          const angle = (index * Math.PI) / 3;
          const [x, y] = [Math.cos(angle) * 0.6, 0.62 + Math.sin(angle) * 0.58];
          return {
            ...{ shape: "ball" as const, bone: "", paint: "#5f5a55" as const },
            ...{ at: [x, y, 0.08 * (index % 2 === 0 ? 1 : -1)] as const, size: [0.14, 0.14, 0.2] as const },
          };
        }),
      ],
    },
    // A round belly of iron on three feet, and what boils over in it shines
    // A jar of glass with a storm inside, held by two rings of copper
    "storm-jar": {
      ...{ shines: true, turn: 0 },
      extra: [
        { shape: "ball", bone: "", paint: "#3f6fb0", at: [0, 0.6, 0], size: [0.5, 0.56, 0.5] },
        { shape: "ball", bone: "", paint: "#bfe6ff", at: [0.1, 0.72, 0.16], size: [0.32, 0.36, 0.38] },
        ...[0.3, 0.86].map((height) => ({
          ...{ shape: "tube" as const, bone: "", paint: "#c8803c" as const },
          ...{
            from: [0, height, 0] as const,
            to: [0, height + 0.08, 0] as const,
            width: [0.48, 0.48] as const,
          },
        })),
        {
          ...{ shape: "tube", bone: "", paint: "#c8803c" },
          ...{ from: [0, 1.08, 0], to: [0, 1.24, 0], width: [0.22, 0.26] },
        },
        {
          shape: "limb",
          bone: "",
          paint: "#e8b070",
          from: [0, 1.2, 0],
          to: [0, 1.6, 0],
          width: [0.05, 0.03],
        },
        { shape: "ball", bone: "", paint: "#fff4a0", at: [0, 1.66, 0], size: [0.12, 0.12, 0.12] },
      ],
    },
    hourglass: hourglass(false),
    "hourglass-turned": hourglass(true),
    bomb: bomb(false),
    "bomb-lit": bomb(true),
    ...{ "voodoo-doll": doll(2), "voodoo-doll-worn": doll(1) },
    ...{ snowball: snowball(1), "snowball-large": snowball(2), "snowball-giant": snowball(3) },
    ...{ "dragon-asleep": dragon(0), "dragon-restless": dragon(1), "dragon-waking": dragon(2) },
    ...{ "circus-cannon": cannon(2), "circus-cannon-last": cannon(1), "circus-cannon-empty": cannon(0) },
    ...{ snapjaw: snapjaw("hungry"), "snapjaw-full": snapjaw("full"), "snapjaw-peckish": snapjaw("peckish") },
    ...{ "jack-box": jack(2), "jack-box-last": jack(1), "jack-box-sprung": jack(0) },
    ...{ scapegoat: goat(false), "scapegoat-cross": goat(true) },
    ...{ "cake-stand": cakes(3), "cake-stand-two": cakes(2), "cake-stand-one": cakes(1) },
    ...{ "cake-stand-empty": cakes(0), "wash-tub": tub, "boomerang-rack": rack },
    ...{ "fishing-rod": rod(0), "fishing-rod-worn": rod(1), "fishing-rod-snapped": rod(2) },
    ...{ "chilli-pot": chilli(2), "chilli-pot-low": chilli(1), "chilli-pot-empty": chilli(0) },
    ...{ "camp-bed": bed(0), "camp-bed-rumpled": bed(1), "camp-bed-broken": bed(2) },
    ...{ totem: totem(null), "totem-left": totem("attacker"), "totem-right": totem("defender") },
    // Two halves that belong together and stand the wrong way round: one is teal below, the other above
    "swap-stone": {
      ...{ shines: true, turn: 0 },
      extra: [
        {
          ...{ shape: "tube", bone: "", paint: "#6c6480" },
          ...{ from: [0, 0, 0], to: [0, 0.14, 0], width: [0.72, 0.64] },
        },
        ...(
          [
            [-0.27, "#38b8b0", "#8c5cd8"],
            [0.27, "#8c5cd8", "#38b8b0"],
          ] as const
        ).flatMap(([x, low, high]) => [
          {
            ...{ shape: "limb" as const, bone: "", paint: low },
            ...{ from: [x, 0.12, 0] as const, to: [x, 0.72, 0] as const, width: [0.22, 0.2] as const },
          },
          {
            ...{ shape: "limb" as const, bone: "", paint: high },
            ...{ from: [x, 0.84, 0] as const, to: [x, 1.4, 0] as const, width: [0.2, 0.14] as const },
          },
        ]),
        { shape: "ball", bone: "", paint: "#fff2c0", at: [0, 0.78, 0], size: [0.16, 0.16, 0.16] },
      ],
    },
    // A clay pot with holes all around, and what comes out of them is grey
    "smoke-pot": {
      ...{ shines: true, turn: 0 },
      extra: [
        { shape: "ball", bone: "", paint: "#8c5a44", at: [0, 0.56, 0], size: [0.54, 0.52, 0.54] },
        {
          ...{ shape: "tube", bone: "", paint: "#6e4232" },
          ...{ from: [0, 0.98, 0], to: [0, 1.16, 0], width: [0.3, 0.38] },
        },
        { shape: "ball", bone: "", paint: "#d8dade", at: [0, 1.22, 0], size: [0.34, 0.24, 0.34] },
        { shape: "ball", bone: "", paint: "#aeb2ba", at: [0.18, 1.44, 0.06], size: [0.24, 0.2, 0.24] },
        ...[0, 1, 2, 3, 4, 5].map((index) => {
          const angle = (index * Math.PI) / 3;
          const [x, z] = [Math.cos(angle) * 0.5, Math.sin(angle) * 0.5];
          return {
            ...{ shape: "ball" as const, bone: "", paint: "#2a2226" as const },
            ...{ at: [x, 0.66, z] as const, size: [0.1, 0.1, 0.1] as const },
          };
        }),
      ],
    },
    // A clay pot with a crust of ice, icicles over its rim and snow on top
    "frost-pot": {
      ...{ shines: true, turn: 0 },
      extra: [
        { shape: "ball", bone: "", paint: "#6fb6d8", at: [0, 0.56, 0], size: [0.54, 0.54, 0.54] },
        { shape: "ball", bone: "", paint: "#dff6ff", at: [-0.12, 0.66, 0.14], size: [0.4, 0.4, 0.42] },
        {
          shape: "tube",
          bone: "",
          paint: "#4a7f9e",
          from: [0, 0.96, 0],
          to: [0, 1.14, 0],
          width: [0.34, 0.42],
        },
        { shape: "ball", bone: "", paint: "#ffffff", at: [0, 1.16, 0], size: [0.42, 0.2, 0.42] },
        ...[0, 1, 2, 3, 4].map((index) => {
          const angle = (index * 2 * Math.PI) / 5;
          const [x, z] = [Math.cos(angle) * 0.42, Math.sin(angle) * 0.42];
          return {
            ...{ shape: "limb" as const, bone: "", paint: "#c4efff" as const },
            ...{ from: [x, 1.1, z] as const, to: [x * 1.12, 0.76 - 0.1 * (index % 2), z * 1.12] as const },
            width: [0.07, 0.01] as const,
          };
        }),
      ],
    },
    // Trunks one above the other between two posts, and it leaks already
    "river-dam": {
      ...{ shines: true, turn: 60 },
      extra: [
        ...[-0.74, 0.74].flatMap((x) => [
          {
            shape: "limb" as const,
            bone: "",
            paint: "#5a3a22" as const,
            from: [x, 0, 0] as const,
            to: [x, 1.5, 0] as const,
            width: [0.17, 0.14] as const,
          },
          {
            shape: "limb" as const,
            bone: "",
            paint: "#6a4628" as const,
            from: [x, 1.1, 0] as const,
            to: [x * 0.9, 0, 0.62] as const,
            width: [0.1, 0.1] as const,
          },
        ]),
        ...[0.2, 0.54, 0.88, 1.2].map((height, index) => ({
          ...{
            shape: "limb" as const,
            bone: "",
            paint: index % 2 ? ("#9a6c40" as const) : ("#84592f" as const),
          },
          ...{
            from: [-0.86, height, 0] as const,
            to: [0.86, height, 0] as const,
            width: [0.17, 0.16] as const,
          },
        })),
        // The water behind it, and what comes through
        { shape: "box", bone: "", paint: "#3f9fd0", at: [0, 0.56, -0.26], size: [0.68, 0.54, 0.13] },
        {
          shape: "limb",
          bone: "",
          paint: "#bfe8ff",
          from: [0.2, 0.72, 0.14],
          to: [0.26, 0.04, 0.42],
          width: [0.05, 0.09],
        },
        {
          shape: "limb",
          bone: "",
          paint: "#bfe8ff",
          from: [-0.36, 0.38, 0.14],
          to: [-0.38, 0.04, 0.32],
          width: [0.04, 0.07],
        },
        { shape: "ball", bone: "", paint: "#8fd0f0", at: [0.1, 0.02, 0.46], size: [0.5, 0.04, 0.24] },
      ],
    },
    // Rings of straw, narrower to the top, on a stool and with a dark hole in front
    // A stake in the ground, and the rope is wound around it: one cut is enough
    "bridge-post": {
      ...{ shines: true, turn: 25 },
      extra: [
        {
          ...{ shape: "limb", bone: "", paint: "#6b4a30", width: [0.2, 0.17] },
          ...{ from: [0, 0, 0], to: [0.08, 1.35, 0] },
        },
        {
          ...{ shape: "limb", bone: "", paint: "#5a3c26", width: [0.13, 0.11] },
          ...{ from: [-0.62, 0, 0.1], to: [0.02, 0.86, 0] },
        },
        ...[0.7, 0.8, 0.9, 1.0].map((height, index) => ({
          ...{ shape: "tube" as const, bone: "", width: [0.27, 0.27] as const },
          paint: index % 2 ? ("#c9a866" as const) : ("#e6cc92" as const),
          ...{ from: [0.05, height, 0] as const, to: [0.05, height + 0.09, 0] as const },
        })),
        // The end of the rope, and a flag, so that it is found
        {
          ...{ shape: "limb", bone: "", paint: "#e6cc92", width: [0.06, 0.05] },
          ...{ from: [0.24, 0.72, 0.1], to: [0.46, 0.06, 0.3] },
        },
        { shape: "ball", bone: "", paint: "#8a6238", at: [0.08, 1.4, 0], size: [0.23, 0.12, 0.23] },
        { shape: "box", bone: "", paint: "#e04848", at: [0.34, 1.22, 0], size: [0.26, 0.13, 0.03] },
      ],
    },
    beehive: {
      ...{ shines: true, turn: 20 },
      extra: [
        ...[
          [-0.4, -0.3],
          [0.4, -0.3],
          [0, 0.45],
        ].map(([x = 0, z = 0]) => ({
          ...{ shape: "limb" as const, bone: "", paint: "#6b4a30" as const, width: [0.07, 0.07] as const },
          ...{ from: [x, 0, z] as const, to: [x * 0.8, 0.36, z * 0.8] as const },
        })),
        {
          shape: "tube",
          bone: "",
          paint: "#8a6238",
          from: [0, 0.34, 0],
          to: [0, 0.44, 0],
          width: [0.68, 0.68],
        },
        ...[0.6, 0.62, 0.56, 0.45, 0.28].map((wide, index) => ({
          ...{ shape: "ball" as const, bone: "" },
          paint: index % 2 === 0 ? ("#e8b04a" as const) : ("#d0963a" as const),
          ...{ at: [0, 0.56 + index * 0.21, 0] as const, size: [wide, 0.16, wide] as const },
        })),
        { shape: "ball", bone: "", paint: "#2a1a0c", at: [0, 0.7, 0.57], size: [0.16, 0.13, 0.08] },
        { shape: "ball", bone: "", paint: "#e8b04a", at: [0, 1.56, 0], size: [0.1, 0.1, 0.1] },
      ],
    },
    "mine-cart": mineCart(),
    "sun-lamp-east": sunLamp(0),
    "sun-lamp-west": sunLamp(180),
    "mirror-up": mirror(30),
    "mirror-down": mirror(150),
    turntable: turntable(2),
    "turntable-last": turntable(1),
    "turntable-stuck": turntable(0),
    // Squat and black, held by brass, and what has run over shines on its lid and beside it
    "oil-keg": {
      ...{ shines: true, turn: 0 },
      extra: [
        {
          shape: "tube",
          bone: "",
          paint: "#3a3040",
          from: [0, 0.04, 0],
          to: [0, 0.56, 0],
          width: [0.46, 0.58],
        },
        {
          shape: "tube",
          bone: "",
          paint: "#3a3040",
          from: [0, 0.56, 0],
          to: [0, 1.08, 0],
          width: [0.58, 0.46],
        },
        ...[0.24, 0.8].map((height) => ({
          ...{ shape: "tube" as const, bone: "", paint: "#d8a03c" as const },
          ...{ from: [0, height, 0] as const, to: [0, height + 0.1, 0] as const },
          width: [0.57, 0.57] as const,
        })),
        { shape: "ball", bone: "", paint: "#7a5c98", at: [0, 1.08, 0], size: [0.38, 0.07, 0.38] },
        {
          shape: "limb",
          bone: "",
          paint: "#5c4674",
          from: [0.42, 1.08, 0.2],
          to: [0.56, 0.4, 0.28],
          width: [0.09, 0.05],
        },
        { shape: "ball", bone: "", paint: "#4a3860", at: [0.6, 0.03, 0.34], size: [0.32, 0.04, 0.26] },
        // A drop as large as a fist, so that nobody takes it for powder
        { shape: "ball", bone: "", paint: "#f0c050", at: [0, 0.56, 0.54], size: [0.17, 0.17, 0.09] },
        {
          shape: "limb",
          bone: "",
          paint: "#f0c050",
          from: [0, 0.62, 0.56],
          to: [0, 0.88, 0.5],
          width: [0.12, 0.01],
        },
      ],
    },
    lodestone: lodestone(2),
    "lodestone-last": lodestone(1),
    "lodestone-spent": lodestone(0),
    // A stout stem under a cap like a cushion, with spots so that it is seen from far away
    "spring-cap": {
      ...{ turn: 0 },
      extra: [
        { shape: "limb", bone: "", paint: "#f3e6cc", from: [0, 0, 0], to: [0, 0.8, 0], width: [0.4, 0.3] },
        {
          shape: "tube",
          bone: "",
          paint: "#dcc6a0",
          from: [0, 0.72, 0],
          to: [0, 0.86, 0],
          width: [0.56, 0.86],
        },
        { shape: "ball", bone: "", paint: "#e8488c", at: [0, 0.98, 0], size: [0.98, 0.46, 0.98] },
        { shape: "ball", bone: "", paint: "#fff2d8", at: [0, 1.36, 0], size: [0.24, 0.11, 0.24] },
        ...[0, 1, 2, 3, 4].map((index) => {
          const angle = (index * 2 * Math.PI) / 5;
          return {
            ...{
              shape: "ball" as const,
              bone: "",
              paint: "#fff2d8" as const,
              size: [0.17, 0.12, 0.17] as const,
            },
            at: [Math.cos(angle) * 0.62, 1.28, Math.sin(angle) * 0.62] as const,
          };
        }),
        // A small one beside it
        {
          shape: "limb",
          bone: "",
          paint: "#f3e6cc",
          from: [0.66, 0, 0.4],
          to: [0.72, 0.3, 0.44],
          width: [0.11, 0.09],
        },
        { shape: "ball", bone: "", paint: "#f0709c", at: [0.72, 0.36, 0.44], size: [0.27, 0.16, 0.27] },
      ],
    },
    // Slim and tall, of drums that no longer sit straight. As long as it falls
    "loose-column": {
      ...{ turn: 20 },
      extra: [
        { shape: "box", bone: "", paint: "#a99a80", at: [0, 0.12, 0], size: [0.56, 0.12, 0.56] },
        ...[0, 1, 2, 3].map((index) => {
          const lean = [0, 0.07, -0.05, 0.06][index] ?? 0;
          const foot = 0.24 + index * 0.86;
          return {
            ...{
              shape: "tube" as const,
              bone: "",
              paint: index % 2 ? ("#d8c9a8" as const) : ("#e9dcc0" as const),
            },
            ...{ from: [lean, foot, 0 - lean] as const, to: [lean, foot + 0.82, 0 - lean] as const },
            width: [0.42 - index * 0.02, 0.4 - index * 0.02] as const,
          };
        }),
        // Dark joints: here it will break
        ...[0, 1, 2].map((index) => ({
          ...{ shape: "tube" as const, bone: "", paint: "#6e6250" as const, width: [0.35, 0.35] as const },
          ...{ from: [0, 1.04 + index * 0.86, 0] as const, to: [0, 1.12 + index * 0.86, 0] as const },
        })),
        { shape: "box", bone: "", paint: "#cbb994", at: [0.06, 3.74, -0.06], size: [0.5, 0.11, 0.5] },
        { shape: "ball", bone: "", paint: "#7d9a4e", at: [0.3, 0.3, 0.32], size: [0.26, 0.14, 0.24] },
      ],
    },
    cauldron: {
      ...{ shines: true, turn: 0 },
      extra: [
        ...[0, 1, 2].map((index) => {
          const [x, z] = [Math.cos((index * 2 * Math.PI) / 3), Math.sin((index * 2 * Math.PI) / 3)];
          return {
            ...{ shape: "limb" as const, bone: "", paint: "#2e3138" as const },
            ...{ from: [x * 0.42, 0, z * 0.42] as const, to: [x * 0.3, 0.4, z * 0.3] as const },
            width: [0.08, 0.1] as const,
          };
        }),
        { shape: "ball", bone: "", paint: "#3c4048", at: [0, 0.68, 0], size: [0.6, 0.5, 0.6] },
        {
          shape: "tube",
          bone: "",
          paint: "#565c68",
          from: [0, 0.98, 0],
          to: [0, 1.12, 0],
          width: [0.5, 0.58],
        },
        { shape: "ball", bone: "", paint: "#8fe04a", at: [0, 1.08, 0], size: [0.5, 0.1, 0.5] },
        ...(
          [
            [0.18, 0.12, 0.13],
            [-0.2, 0.05, 0.1],
            [0.02, -0.22, 0.09],
          ] as const
        ).map(([x, z, size]) => ({
          ...{ shape: "ball" as const, bone: "", paint: "#d4ff8a" as const },
          ...{ at: [x, 1.17, z] as const, size: [size, size, size] as const },
        })),
      ],
    },
    gong: gong(2),
    "gong-last": gong(1),
    "gong-cracked": gong(0),
    // Bars on all six sides, and somebody who waits behind them
    cage: {
      ...{ shines: true, turn: 0 },
      extra: [
        ...[0.06, 1.62].map((up) => ({
          ...{ shape: "tube" as const, bone: "", paint: "#5a3a2c" as const },
          ...{ from: [0, up - 0.06, 0] as const, to: [0, up + 0.06, 0] as const },
          width: [0.68, 0.68] as const,
        })),
        ...Array.from({ length: 12 }, (_, index) => {
          const [x, z] = [Math.cos((index * Math.PI) / 6), Math.sin((index * Math.PI) / 6)];
          return {
            ...{ shape: "limb" as const, bone: "", paint: "#98a4aa" as const },
            ...{ from: [x * 0.6, 0.1, z * 0.6] as const, to: [x * 0.6, 1.6, z * 0.6] as const },
            width: [0.045, 0.045] as const,
          };
        }),
        { shape: "ball", bone: "", paint: GOLD, at: [0, 1.74, 0], size: [0.16, 0.16, 0.16] },
        { shape: "limb", bone: "", paint: "#8a6a50", from: [0, 0.1, 0], to: [0, 0.75, 0], width: [0.3, 0.2] },
        { shape: "ball", bone: "", paint: "#e0b896", at: [0, 0.98, 0], size: [0.22, 0.24, 0.22] },
      ],
    },
    // Not to be taken for a keg: dark violet, with gold on it and beside it
    chest: {
      ...{ thing: "chest_gold", size: 0.95, turn: 25, shines: true },
      paint: [
        ["#9b5a45", "#5d3a8e"],
        ["#98a4aa", GOLD],
      ],
      extra: [
        [0.5, 0.42],
        [-0.55, 0.3],
        [0.2, 0.62],
        [-0.25, 0.58],
      ].map(([x = 0, z = 0]) => ({
        ...{ shape: "ball" as const, bone: "", paint: GOLD },
        ...{ at: [x, 0.05, z] as const, size: [0.13, 0.04, 0.13] as const },
      })),
    },
  },
  effects,
  moods,
  // Steel, bright and dark, and what we have painted golden
  metals: ["#98a4aa", "#737c81", "#d0d8db", GOLD],
  town,
  skits,
  preludes,
};
