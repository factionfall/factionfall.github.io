// What the battles sound like. Files: `npm run sounds`, sources in docs/ASSETS.md.
import type { SoundDef, SoundDefs, SoundsLook } from "../../../src/story/sound.ts";
import { FORMS } from "../factions/ranks.ts";
import { asBefore } from "./fused.ts";

/** "blade", 3 → sounds/blade-1.mp3 to blade-3.mp3 */
const takes = (name: string, count: number, loud = 100): SoundDef => ({
  files: Array.from({ length: count }, (_, index) => `sounds/${name}-${index + 1}.mp3`),
  loud,
});

const blunt: SoundDefs = { strike: takes("blunt", 2) };
const chain: SoundDefs = { push: takes("pull", 1, 80) };
const gun: SoundDefs = { shoot: takes("gun", 2, 85) };
const thrown: SoundDefs = { shoot: takes("throw", 1, 90), impact: takes("blade", 3, 80) };
const fire: SoundDefs = { shoot: takes("fire", 2, 90), impact: takes("impact", 3, 80) };
const magic: SoundDefs = { shoot: takes("magic", 2, 60) };
/** From two hexes away with something long: the weapon is swung, nothing flies. */
const reach: SoundDefs = { shoot: takes("swing", 3, 50), impact: takes("blade", 3, 80) };
const boulder: SoundDefs = { shoot: takes("throw", 1, 90), impact: takes("push", 2, 90) };
const heavy: SoundDefs = { strike: takes("push", 2, 110), step: takes("kick", 1, 40) };
const bones: SoundDefs = { rout: takes("bones", 1, 90) };
const beast: SoundDefs = { rout: takes("growl", 2, 80) };

const kinds: Readonly<Record<string, SoundDefs>> = {
  "humans.guard": blunt,
  "humans.priest": magic,
  "orcs.brawler": { ...blunt, ...beast },
  "orcs.thrower": { ...thrown, ...beast },
  "orcs.basher": { ...blunt, ...beast },
  "orcs.shaman": { ...magic, ...beast },
  "orcs.berserker": beast,
  "darkelves.warden": chain,
  "darkelves.witch": magic,
  "demons.imp": beast,
  "demons.spitter": { ...fire, ...beast },
  "demons.horned": { ...blunt, ...beast },
  "demons.tormentor": { ...magic, ...chain, ...beast },
  "demons.fiend": beast,
  "dwarves.marksman": gun,
  "dwarves.shieldbearer": blunt,
  "dwarves.runesmith": { ...magic, ...blunt },
  "dwarves.bombardier": { ...blunt, shoot: takes("throw", 1, 90) },
  "necromancers.skeleton": bones,
  "necromancers.archer": bones,
  "necromancers.boneguard": { ...blunt, ...bones },
  "necromancers.caller": magic,
  "necromancers.reaper": chain,
  "humans.lancer": reach,
  "humans.grenadier": { shoot: takes("throw", 1, 90) },
  "humans.archmage": magic,
  "humans.goliath": heavy,
  "orcs.hunter": { ...reach, ...beast },
  "orcs.brewer": { ...blunt, ...beast },
  "orcs.hurler": { ...boulder, ...beast },
  "orcs.troll": { ...heavy, ...beast },
  "darkelves.knifer": thrown,
  "darkelves.weaver": magic,
  "darkelves.obsidian": { ...heavy, ...chain },
  "demons.lasher": { ...reach, ...chain, ...beast },
  "demons.bloodpriest": { ...magic, ...beast },
  "demons.warlock": { ...fire, ...beast },
  "demons.behemoth": { ...heavy, ...beast, shoot: takes("fire", 2, 100) },
  "dwarves.hammerer": { ...boulder, ...blunt },
  "dwarves.hookman": chain,
  "dwarves.cannoneer": { shoot: takes("gun", 2, 110) },
  "dwarves.golem": heavy,
  "necromancers.plague": { shoot: takes("throw", 1, 90), ...bones },
  "necromancers.lich": magic,
  "necromancers.bonegiant": { ...heavy, ...bones },
};
const leaders: Readonly<Record<string, SoundDefs>> = {
  "humans.king": { ...heavy, strike: takes("blade", 3, 110) },
  "orcs.warlord": { ...heavy, ...beast },
  "darkelves.queen": { ...magic, ...chain },
  "demons.overlord": { ...heavy, ...chain, ...beast, shoot: takes("fire", 2, 100) },
  "dwarves.runelord": { ...heavy, shoot: takes("throw", 1, 90) },
  "necromancers.deathking": { ...heavy, ...bones },
  "necromancers.risen": bones,
  "demons.ember": beast,
};

const gush = takes("poison", 2, 120);
const sand: SoundDefs = { cast: takes("sand", 2, 75) };
const needle: SoundDefs = { cast: takes("prick", 2, 70) };
const drums: SoundDefs = { cast: takes("totem", 2, 85) };
const boom = takes("boom", 2, 140);
const snow: SoundDefs = { roll: takes("snow", 2, 85), break: takes("splat", 2, 95) };
const sleeper: SoundDefs = { cast: takes("snore", 2, 85), burst: takes("roar", 2, 130) };

const launch: SoundDefs = { burst: takes("launch", 2, 110) };
const teeth: SoundDefs = { cast: takes("chomp", 2, 95) };
const coil: SoundDefs = { cast: takes("spring", 2, 110) };
const goat: SoundDefs = { cast: takes("bleat", 2, 80) };
const cream: SoundDefs = { cast: takes("cream", 2, 95) };
const cast: SoundDefs = { cast: takes("cast", 2, 90) };
const gulp: SoundDefs = { cast: takes("gulp", 2, 90) };
const nap: SoundDefs = { cast: takes("nap", 2, 85) };

export const sounds = {
  cues: {
    step: takes("step", 4, 28),
    swing: takes("swing", 3, 35),
    strike: takes("blade", 3, 85),
    shoot: takes("bow", 2, 75),
    impact: takes("impact", 3, 85),
    block: takes("block", 2, 70),
    cast: takes("magic", 2, 60),
    push: takes("push", 2),
    heal: takes("heal", 1, 60),
    shield: takes("shield", 1, 60),
    poison: takes("poison", 2, 60),
    // As close to a buzz as there is
    sting: takes("poison", 2, 45),
    barrier: takes("barrier", 1, 80),
    kick: takes("kick", 1, 90),
    roll: takes("roll", 1, 55),
    burst: takes("burst", 2, 130),
    break: takes("break", 2, 80),
    drop: takes("drop", 1, 70),
    rout: takes("fall", 2, 80),
    // They throw their weapons down
    retreat: takes("fall", 2, 60),
    win: takes("win", 1, 70),
    lose: takes("lose", 1, 75),
  },
  units: {
    ...Object.fromEntries(
      Object.entries(kinds).flatMap(([id, defs]) => FORMS.map(({ end }) => [id + end, defs])),
    ),
    ...asBefore(kinds),
    ...leaders,
    // Hot water and no powder
    ...{ "geyser-east-hot": { burst: gush }, "geyser-west-hot": { burst: gush } },
    "smoke-pot": { burst: takes("puff", 2, 95) },
    ...{ hourglass: sand, "hourglass-turned": sand },
    ...{ bomb: { cast: takes("fuse", 2, 80), burst: boom }, "bomb-lit": { burst: boom } },
    ...{ "voodoo-doll": needle, "voodoo-doll-worn": needle },
    ...{ totem: drums, "totem-left": drums, "totem-right": drums },
    ...{ "circus-cannon": launch, "circus-cannon-last": launch },
    snapjaw: teeth,
    ...{ "jack-box": coil, "jack-box-last": coil },
    ...{ scapegoat: goat, "scapegoat-cross": goat },
    ...{ "cake-stand": cream, "cake-stand-two": cream, "cake-stand-one": cream },
    "wash-tub": { cast: takes("slosh", 2, 90) },
    "boomerang-rack": { cast: takes("whirl", 2, 85) },
    ...{ "fishing-rod": cast, "fishing-rod-worn": cast },
    ...{ "chilli-pot": gulp, "chilli-pot-low": gulp },
    ...{ "camp-bed": nap, "camp-bed-rumpled": nap },
    "swap-stone": { cast: takes("swap", 2, 65) },
    ...{ snowball: snow, "snowball-large": snow, "snowball-giant": snow },
    ...{ "dragon-asleep": sleeper, "dragon-restless": sleeper, "dragon-waking": sleeper },
  },
} satisfies SoundsLook;
