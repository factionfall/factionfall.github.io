// Checks of story packs (ARCHITECTURE §7.4). Every function returns a list of problems as text, empty = fine.
// The compiler has checked the shape already; here is what types cannot express.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, isAbsolute, join, normalize } from "node:path";
import { drawBoard } from "../../src/core/battle/board.ts";
import { battleGame } from "../../src/core/battle/fromStory.ts";
import { LOST, sinksAt } from "../../src/core/battle/sink.ts";
import { fromOffset, hexKey } from "../../src/core/hex.ts";
import { costOf, recruit, recruitsOf, startLadder } from "../../src/core/ladder.ts";
import { challenge, challengesOf, foesOf, ladderBattle } from "../../src/core/ladderBattle.ts";
import { fits } from "../../src/core/ladderCustom.ts";
import { freeBattle, freePlaces, readFreeChoice } from "../../src/core/ladderFree.ts";
import { formsOf, recruitRoles } from "../../src/core/ladderMerge.ts";
import { stepsOf } from "../../src/core/ladderWays.ts";
import { readMap } from "../../src/core/map.ts";
import { readPuzzle } from "../../src/core/puzzleCode.ts";
import { moveCostOf } from "../../src/core/rules.ts";
import { DIFFICULTIES } from "../../src/core/state.ts";
import { DEFENDERS } from "../../src/core/world/city.ts";
import { clashBattle } from "../../src/core/world/clash.ts";
import { ZONE } from "../../src/core/world/deploy.ts";
import { drawWorld } from "../../src/core/world/draw.ts";
import { canPay } from "../../src/core/world/economy.ts";
import { worldGame } from "../../src/core/world/fromStory.ts";
import { ENGINE_VERSION } from "../../src/story/load.ts";
import { readKit } from "../../src/view3d/kit.ts";
import { campaignIds, campaignKeys, checkCampaigns } from "./campaign-checks.mjs";
import { musicFiles, soundFiles } from "./stories.mjs";
import { checkTown, townKeys } from "./town-checks.mjs";

const ID = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;
const COLOUR = /^#[0-9a-f]{6}$/;
const ROLES = ["money", "build", "upkeep", "rare"];
const ASSET_TYPES = [".svg", ".png", ".webp"];
// The catalogue in src/story/sound.ts
const SOUND_CUES = [
  ...[
    "step",
    "swing",
    "strike",
    "shoot",
    "impact",
    "block",
    "cast",
    "push",
    "heal",
    "shield",
    "poison",
    "sting",
  ],
  ...["barrier", "kick", "roll", "burst", "break", "drop", "rout", "retreat", "win", "lose"],
];
const MAX_SOUND_BYTES = 32 * 1024;
const MAX_MUSIC_BYTES = 1280 * 1024;
const MAX_HEIGHT = 3;
const MAX_BOARD = 30;
const BOARD_SEEDS = 20;
const MAX_PARTS = 48;
const MAX_PUFFS = 60;
const MAX_SVG_BYTES = 8 * 1024;
const MAX_STORY_BYTES = 15 * 1024 * 1024; // ARCHITECTURE §12
const MIN_CONTRAST = 4.5; // WCAG AA for text (§11)
const MIN_CONTRAST_SHAPE = 3; // The same for lines and shapes

// Everything with an id, by the prefix of its text and look keys. A new kind of content needs a line here.
export function contentIds(pack) {
  const ids = (list) => list.map((entry) => entry.id);
  return {
    resource: ids(pack.resources),
    terrain: ids(pack.terrain),
    obstacle: ids(pack.obstacles ?? []),
    faction: ids(pack.factions),
    order: ids(pack.factions.flatMap(({ orders }) => orders ?? [])),
    unit: ids(pack.units),
    spell: ids(pack.spells),
    hero: ids(pack.heroes),
    skill: ids(pack.skills),
    map: [...ids(pack.maps), ...ids(pack.boards ?? [])],
    battle: ids(pack.battles),
    ladder: ids(pack.ladders ?? []),
    challenge: [...new Set((pack.ladders ?? []).flatMap(({ challenges }) => ids(challenges)))],
    free: [
      ...new Set(
        (pack.ladders ?? []).flatMap(({ free = [], custom }) => [
          ...ids(free),
          ...(custom ? [custom.id] : []),
        ]),
      ),
    ],
    badge: [
      ...new Set(
        [...(pack.ladders ?? []), ...(pack.campaigns ?? [])].flatMap(({ badges = [] }) => ids(badges)),
      ),
    ],
    title: [...new Set((pack.ladders ?? []).flatMap(({ titles = [] }) => ids(titles)))],
    law: [...new Set((pack.ladders ?? []).flatMap(({ laws = [] }) => ids(laws)))],
    doctrine: [...new Set((pack.ladders ?? []).flatMap(({ doctrines }) => ids(doctrines?.kinds ?? [])))],
    item: ids(pack.items ?? []),
    perk: ids(pack.perks ?? []),
    growth: ids(pack.growths ?? []),
    heirloom: ids(pack.heirlooms ?? []),
    branch: [...new Set((pack.perks ?? []).map(({ branch }) => branch))],
    boon: ids(pack.boons ?? []),
    talent: [...new Set(pack.units.flatMap(({ talent }) => talent ?? []))],
    building: ids(pack.buildings),
    outpost: ids(pack.outposts),
    find: ids(pack.finds),
    world: [...ids(pack.worlds), ...ids(pack.recipes)],
    ...campaignIds(pack),
  };
}

export function checkPack(pack, dir) {
  return [
    ...checkIds(pack, dir),
    ...checkValues(pack),
    ...pack.maps.flatMap((map) =>
      checkMap(
        map,
        new Set(pack.terrain.map(({ id }) => id)),
        new Set((pack.obstacles ?? []).map(({ id }) => id)),
      ),
    ),
    ...(pack.boards ?? []).flatMap((board) => checkBoard(board, pack)),
    ...pack.battles.flatMap((battle) => checkBattle(battle, pack)),
    ...checkCampaigns(pack, checkBattle),
    ...(pack.ladders ?? []).flatMap((ladder) => checkLadder(ladder, pack)),
    ...pack.worlds.flatMap((world) => checkWorld(world, pack)),
    ...pack.recipes.flatMap((recipe) => checkRecipe(recipe, pack)),
    ...checkTexts(pack),
    ...checkTheme(pack),
    ...checkAssets(pack, dir),
    ...checkFigures(pack),
    ...checkModels(pack, dir),
    ...checkSounds(pack, dir),
  ];
}

function checkIds(pack, dir) {
  const problems = [];
  if (pack.id !== basename(dir)) problems.push(`id "${pack.id}" differs from the folder name`);
  if (!/^\d+\.\d+\.\d+$/.test(pack.version)) problems.push(`version "${pack.version}" is not x.y.z`);
  if (pack.engine !== ENGINE_VERSION) problems.push(`engine ${pack.engine}, expected ${ENGINE_VERSION}`);
  const seen = new Set();
  for (const id of [pack.id, ...Object.values(contentIds(pack)).flat()]) {
    if (!ID.test(id)) problems.push(`id "${id}": only lower case letters, digits, "-" and "."`);
    if (seen.has(id)) problems.push(`id "${id}" is used twice`);
    seen.add(id);
  }
  return problems;
}

function checkValues(pack) {
  const problems = [];
  const { resources, terrain, factions, units, maps } = pack;
  if (resources.length < 2 || resources.length > 6)
    problems.push(`${resources.length} resources, allowed: 2–6`);
  if (!resources.some(({ role }) => role === "money")) problems.push('no resource with the role "money"');
  for (const { id, role } of resources) {
    if (!ROLES.includes(role)) problems.push(`resource.${id}: unknown role "${role}"`);
  }
  for (const { id, moveCost, cover = 0 } of terrain) {
    if (moveCost !== null && !(Number.isSafeInteger(moveCost) && moveCost > 0)) {
      problems.push(`terrain.${id}: moveCost ${moveCost} is neither a positive integer nor null`);
    }
    if (!Number.isSafeInteger(cover) || cover < 0 || cover > 100)
      problems.push(`terrain.${id}: cover ${cover} is not a percentage from 0 to 100`);
  }
  for (const { id, moveCost, harm } of terrain) {
    if (harm === undefined) continue;
    if (!(Number.isSafeInteger(harm) && harm > 0)) problems.push(`terrain.${id}: harm ${harm}`);
    if (moveCost === null) problems.push(`terrain.${id}: nobody can stand here, so nobody comes to harm`);
  }
  for (const { id, moveCost, slippery } of terrain) {
    if (slippery && moveCost === null) problems.push(`terrain.${id}: slippery, but nobody can come here`);
  }
  for (const { id, moveCost, fierce } of terrain) {
    if (fierce === undefined) continue;
    if (!Number.isSafeInteger(fierce) || fierce < 1 || fierce > 100 || moveCost === null)
      problems.push(
        `terrain.${id}: fierce ${fierce} is not a percentage from 1 to 100, or nobody can stand here`,
      );
  }
  for (const { id, moveCost, harm, mends } of terrain) {
    if (!mends) continue;
    if (!(Number.isSafeInteger(mends.amount) && mends.amount > 0))
      problems.push(`terrain.${id}: mends ${mends.amount}`);
    if (moveCost === null || harm) problems.push(`terrain.${id}: nobody can rest here, so nobody is healed`);
    const to = terrain.find((other) => other.id === mends.to);
    if (!to || to.moveCost === null || to.mends)
      problems.push(`terrain.${id}: dries up to "${mends.to}", where nobody can stand or which heals again`);
  }
  for (const { id, moveCost, grants, ...more } of terrain) {
    if (!grants) continue;
    const [value] = [grants.amount, grants.percent, grants.hits].filter((one) => one !== undefined);
    if (!["shield", "rouse", "ward"].includes(grants.use) || !Number.isSafeInteger(value) || value < 1)
      problems.push(`terrain.${id}: grants ${grants.use} ${value}`);
    if (moveCost === null || more.harm || more.mends || more.gives || more.leads || more.flows)
      problems.push(`terrain.${id}: ground with a gift does nothing else, and everybody can enter it`);
    const to = terrain.find((other) => other.id === grants.to);
    if (!to || to.moveCost === null || to.grants)
      problems.push(`terrain.${id}: becomes "${grants.to}", where nobody can stand or which gives again`);
  }
  for (const { id, moveCost, mends, gives } of terrain) {
    if (gives === undefined) continue;
    if (moveCost === null || mends)
      problems.push(`terrain.${id}: nobody comes to rest here, so it never gives way`);
    const to = terrain.find((other) => other.id === gives);
    if (!to || gives === id || (to.moveCost === null && !to.chasm))
      problems.push(`terrain.${id}: gives way to "${gives}", where nobody can stand or fall`);
  }
  for (const { id, moveCost, leads, ...more } of terrain) {
    if (leads && (moveCost === null || more.harm || more.mends || more.gives || more.slippery))
      problems.push(`terrain.${id}: a gate does nothing else, and everybody can enter it`);
  }
  for (const { id, moveCost, flows, ...more } of terrain) {
    if (!flows) continue;
    if (moveCost === null || more.harm || more.mends || more.gives || more.slippery || more.leads)
      problems.push(`terrain.${id}: a current does nothing else, and everybody can enter it`);
    const { to, distance } = flows;
    if (!(Number.isSafeInteger(to) && to >= 0 && to < 6 && Number.isSafeInteger(distance) && distance > 0))
      problems.push(`terrain.${id}: flows ${distance} hexes to ${to}`);
  }
  for (const { id, moveCost, tosses, cover: _, ...more } of terrain) {
    if (tosses === undefined) continue;
    if (!Number.isSafeInteger(tosses) || tosses < 1) problems.push(`terrain.${id}: tosses ${tosses} hexes`);
    if (moveCost === null || Object.keys(more).length > 0)
      problems.push(`terrain.${id}: a seesaw does nothing else, and everybody can enter it`);
  }
  for (const { id, moveCost, guides, cover: _, ...more } of terrain) {
    if (guides && (moveCost === null || Object.keys(more).length > 0))
      problems.push(`terrain.${id}: rails do nothing else, and everybody can enter them`);
  }
  for (const { id, moveCost, spreads, burns } of terrain) {
    const other = (name) => terrain.find((one) => one.id === name && name !== id);
    if (spreads) {
      if (!(Number.isSafeInteger(spreads.every) && spreads.every > 0))
        problems.push(`terrain.${id}: spreads after every ${spreads.every} rounds`);
      // Otherwise it could wall somebody in
      if (moveCost === null || !other(spreads.onto))
        problems.push(`terrain.${id}: spreads onto "${spreads.onto}", or nobody can stand on it`);
    }
    if (!burns) continue;
    problems.push(...checkBurn(`terrain.${id}`, burns));
    const to = other(burns.to);
    if (!to || to.moveCost === null || to.burns)
      problems.push(
        `terrain.${id}: burns down to "${burns.to}", where nobody can stand or which burns again`,
      );
  }
  for (const { id, moveCost, wet, melts, burns, steams } of terrain) {
    if (steams && !wet) problems.push(`terrain.${id}: steams, but is not wet`);
    if (wet && moveCost === null) problems.push(`terrain.${id}: wet ground, but nobody can stand there`);
    if (melts === undefined) continue;
    const to = terrain.find((other) => other.id === melts);
    if (!to || to.moveCost === null || to.melts || moveCost === null || burns)
      problems.push(`terrain.${id}: melts into "${melts}", where nobody can stand or which melts again`);
  }
  for (const { id, moveCost, fills } of terrain) {
    if (fills === undefined) continue;
    const to = terrain.find((other) => other.id === fills);
    if (!to || to.moveCost === null || to.fills || moveCost === null)
      problems.push(`terrain.${id}: fills up to "${fills}", where nobody can stand or which fills up again`);
  }
  for (const { id, moveCost, hangs, cover: _, ...more } of terrain) {
    if (hangs === undefined) continue;
    if (!terrain.find((other) => other.id === hangs)?.chasm)
      problems.push(`terrain.${id}: hangs over "${hangs}", which is no chasm`);
    if (moveCost === null || Object.keys(more).length > 0)
      problems.push(`terrain.${id}: a bridge does nothing else, and everybody can enter it`);
  }
  for (const { id, moveCost, slips, cover: _, ...more } of terrain) {
    if (!slips) continue;
    const { to, distance, harm, leaves, buries } = slips;
    if (!(to >= 0 && to < 6) || ![to, distance, harm].every(Number.isSafeInteger) || distance < 1 || harm < 1)
      problems.push(`terrain.${id}: slips ${distance} hexes to ${to} with harm ${harm}`);
    for (const next of [leaves, buries]) {
      const found = terrain.find((other) => other.id === next);
      if (!found || found.moveCost === null || found.slips)
        problems.push(`terrain.${id}: becomes "${next}", where nobody can stand or which slips again`);
    }
    if (moveCost === null || Object.keys(more).length > 0)
      problems.push(`terrain.${id}: a slope does nothing else, and everybody can enter it`);
  }
  for (const { id, moveCost, floats, cover: _, ...more } of terrain) {
    if (!floats) continue;
    const { to, distance, over, back } = floats;
    if (!(to >= 0 && to < 6) || ![to, distance].every(Number.isSafeInteger) || distance < 1)
      problems.push(`terrain.${id}: drifts ${distance} hexes to ${to}`);
    if (!terrain.find((other) => other.id === over)?.chasm)
      problems.push(`terrain.${id}: floats over "${over}", which is no chasm`);
    const other = terrain.find((one) => one.id === back)?.floats;
    if (other?.back !== id || other.over !== over || other.to !== (to + 3) % 6 || other.distance !== distance)
      problems.push(`terrain.${id}: "${back}" is not the same raft on its way back`);
    if (moveCost === null || Object.keys(more).length > 0)
      problems.push(`terrain.${id}: a raft does nothing else, and everybody can enter it`);
  }
  for (const { id, moveCost, spouts, cover: _, ...more } of terrain) {
    if (!spouts) continue;
    const { to, next } = spouts;
    if (!(to >= 0 && to < 6) || !Number.isSafeInteger(to)) problems.push(`terrain.${id}: throws to ${to}`);
    // Round and round, and the arrow stays as it is
    const cycle = [id];
    for (let one = next; one !== id && cycle.length <= terrain.length; ) {
      cycle.push(one);
      one = terrain.find((other) => other.id === one)?.spouts?.next;
    }
    const kinds = cycle.map((one) => terrain.find((other) => other.id === one)?.spouts);
    if (cycle.length < 2 || kinds.some((one) => one?.to !== to) || !kinds.some((one) => one?.blows))
      problems.push(`terrain.${id}: "${next}" does not lead back to it, never blows or points elsewhere`);
    if (moveCost === null || Object.keys(more).length > 0)
      problems.push(`terrain.${id}: a geyser does nothing else, and everybody can enter it`);
  }
  for (const { id, moveCost, sinks, cover: _, ...more } of terrain) {
    if (sinks === undefined) continue;
    if (!(sinks > 0) || !Number.isSafeInteger(sinks)) problems.push(`terrain.${id}: sinks ${sinks}`);
    if (moveCost === null || Object.keys(more).length > 0)
      problems.push(`terrain.${id}: quicksand does nothing else, and everybody can enter it`);
  }
  for (const { id, moveCost, chasm } of terrain) {
    if (chasm && moveCost !== null) problems.push(`terrain.${id}: a chasm needs the moveCost null`);
  }
  const pieces = [
    ...(pack.items ?? []).map((one) => ["item", one]),
    ...(pack.perks ?? []).map((one) => ["perk", one]),
    ...(pack.growths ?? []).map((one) => ["growth", { ...one, cost: {} }]),
  ];
  for (const [kind, { id, cost, far, ability, charge, steady, branch: _, ...values }] of pieces) {
    const at = `${kind}.${id}`;
    problems.push(...checkAmounts(`${at}: cost`, cost, resources), ...checkCharge(at, charge));
    // The signs keep a unit apart from what it carries and what it has learned
    if (/[+~]/.test(id)) problems.push(`${at}: "+" and "~" are not allowed`);
    if (kind === "growth" && pack.perks?.some((perk) => perk.id === id))
      problems.push(`${at}: a perk has the same id`);
    if (ability) problems.push(...checkAbilities(at, [ability], pack));
    if (!ability && !charge && !steady && Object.keys(values).length === 0)
      problems.push(`${at}: does nothing`);
    for (const [name, value] of Object.entries(values))
      if (!Number.isSafeInteger(value) || value === 0) problems.push(`${at}: ${name} ${value}`);
  }
  for (const { id, ability, steady: _, reward, features = [], ...values } of pack.heirlooms ?? []) {
    const at = `heirloom.${id}`;
    // It becomes part of the id of a unit in battle
    if (/[+~]/.test(id)) problems.push(`${at}: "+" and "~" are not allowed`);
    if (ability) problems.push(...checkAbilities(at, [ability], pack));
    problems.push(...checkAmounts(`${at}: reward`, reward, resources));
    for (const { terrain: ground, obstacle } of features) {
      const known = ground
        ? terrain.some((one) => one.id === ground)
        : pack.obstacles?.some((one) => one.id === obstacle);
      if (!known) problems.push(`${at}: unknown "${ground ?? obstacle}" on the board`);
    }
    for (const [name, value] of Object.entries(values))
      if (!Number.isSafeInteger(value) || value === 0) problems.push(`${at}: ${name} ${value}`);
  }
  for (const { id, order } of pack.factions) {
    const { use: _use, id: _id, ...values } = order ?? {};
    for (const [name, value] of Object.entries(values))
      if (!Number.isSafeInteger(value) || value < 1) problems.push(`faction.${id}: order: ${name} ${value}`);
  }
  for (const obstacle of pack.obstacles ?? [])
    problems.push(
      ...checkObstacle(obstacle, { terrain, resources, units, factions, obstacles: pack.obstacles }),
    );
  for (const unit of units) {
    problems.push(...checkUnit(`unit.${unit.id}`, unit, pack));
    problems.push(...checkAmounts(`unit.${unit.id}: upkeep`, unit.upkeep, resources));
    problems.push(...checkAmounts(`unit.${unit.id}: cost`, unit.cost, resources));
  }
  for (const { id, income } of factions) {
    problems.push(...checkAmounts(`faction.${id}: income`, income, resources));
  }
  for (const { id, evolves } of units) {
    if (!evolves) continue;
    if (!Number.isSafeInteger(evolves.experience) || evolves.experience < 1)
      problems.push(`unit.${id}: evolves with experience ${evolves.experience}, not a positive integer`);
    for (const to of evolves.to) {
      if (!units.some((unit) => unit.id === to)) problems.push(`unit.${id}: evolves to unknown unit "${to}"`);
      // Where there are only ladders, squads rise in the camp
      const rises = (pack.ladders ?? []).length > 0 && pack.buildings.length === 0;
      if (!rises && !pack.buildings.some(({ recruits = [] }) => recruits.includes(to)))
        problems.push(`unit.${id}: no city can have "${to}", so it never evolves`);
    }
  }
  for (const skill of pack.skills) problems.push(...checkSkill(skill, pack));
  for (const find of pack.finds) problems.push(...checkFind(find, pack));
  for (const building of pack.buildings) problems.push(...checkBuilding(building, pack));
  for (const { id, income } of pack.outposts) {
    problems.push(...checkAmounts(`outpost.${id}: income`, income, resources));
  }
  for (const { id, use, item, ...values } of pack.boons ?? []) {
    if (use === "item" && !pack.items?.some((one) => one.id === item))
      problems.push(`boon.${id}: unknown item "${item}"`);
    for (const [name, value] of Object.entries(values))
      if (!Number.isSafeInteger(value) || value < 1) problems.push(`boon.${id}: ${name} ${value}`);
  }
  for (const spell of pack.spells) {
    const at = `spell.${spell.id}`;
    problems.push(...checkEffect(at, spell, pack));
    if (!Number.isSafeInteger(spell.cost) || spell.cost < 1)
      problems.push(`${at}: cost ${spell.cost} is not a positive integer`);
    if (!pack.heroes.some((hero) => hero.spells.includes(spell.id))) problems.push(`${at}: no hero has it`);
  }
  for (const hero of pack.heroes) problems.push(...checkHero(hero, pack));
  for (const { id, trade = 0, morale } of factions) {
    problems.push(...checkCharge(`faction.${id}`, morale, "morale"));
    if (!Number.isSafeInteger(trade) || trade < 0)
      problems.push(`faction.${id}: trade ${trade} is not an integer from 0`);
  }
  if (factions.filter(({ neutral }) => !neutral).length < 2) problems.push("fewer than 2 factions to play");
  if (maps.length === 0 && !pack.boards?.length) problems.push("no map");
  problems.push(...checkModules(pack));
  return problems;
}

function checkObstacle(
  {
    id,
    shelter = 0,
    roll,
    blast,
    breaks,
    crash,
    lever,
    loot,
    captive,
    burns,
    fires,
    booms,
    rams,
    bounces,
    topples,
    spins,
    holds,
    tethers,
    yields,
    carried,
    rides,
    swarms,
    rallies = 0,
    soothes,
    shines,
    mirrors,
    sands,
    fuse,
    swaps,
    pricks,
    serves,
    swells,
    dozes,
    hurls,
    snaps,
    digests,
    punches,
    spares,
    pelts,
    spills,
    loops,
    naps,
    reels,
    spices,
  },
  { terrain, resources, units, factions, obstacles },
) {
  const problems = [];
  const at = `obstacle.${id}`;
  if (!Number.isSafeInteger(shelter) || shelter < 0 || shelter > 100)
    problems.push(`${at}: shelter ${shelter} is not a percentage from 0 to 100`);
  const { burn, poison, attack, shocks, to, ...values } = blast ?? {};
  // What only poisons or covers the ground hurts nobody at once
  if (blast && !(Number.isSafeInteger(attack) && attack >= (poison || to || values.smokes ? 0 : 1)))
    problems.push(`${at}: attack ${attack} is not a positive integer`);
  if (shocks && (burn || poison)) problems.push(`${at}: a shock neither burns nor poisons`);
  if (to !== undefined) {
    const { moveCost = null, harm, leads, gives } = terrain.find((one) => one.id === to) ?? {};
    // Nobody may be hurt or lost by it without a blow
    if (moveCost === null || harm || leads || gives) problems.push(`${at}: covers the ground with "${to}"`);
    if (burn || shocks) problems.push(`${at}: what covers the ground neither burns nor shocks`);
  }
  problems.push(...checkBurn(at, burn), ...checkBurn(at, burns));
  for (const [name, value] of Object.entries({
    roll: roll ?? 1,
    crash: crash ?? 1,
    bounces: bounces ?? 1,
    swarms: swarms ?? 1,
    swaps: swaps ?? 1,
    pricks: pricks?.harm ?? 1,
    "serves.radius": serves?.radius ?? 1,
    "dozes.radius": dozes?.radius ?? 1,
    "dozes.breath.attack": dozes?.breath?.attack ?? 1,
    "hurls.reach": hurls?.reach ?? 1,
    "hurls.attack": hurls?.attack ?? 1,
    "snaps.harm": snaps?.harm ?? 1,
    "punches.reach": punches?.reach ?? 1,
    "punches.attack": punches?.attack ?? 1,
    "punches.force": punches?.force ?? 1,
    "spares.butts": spares?.butts ?? 1,
    "pelts.reach": pelts?.reach ?? 1,
    "spills.reach": spills?.reach ?? 1,
    "loops.side": loops?.side ?? 1,
    "loops.attack": loops?.attack ?? 1,
    "naps.heals": naps?.heals ?? 1,
    "reels.reach": reels?.reach ?? 1,
    "spices.attacks": spices?.attacks ?? 1,
    "spices.harm": spices?.harm ?? 1,
    ...poison,
    ...values,
  })) {
    if (!Number.isSafeInteger(value) || value < 1)
      problems.push(`${at}: ${name} ${value} is not a positive integer`);
  }
  if (rams) {
    if (!roll || blast) problems.push(`${at}: only what rolls and does not go off can ram`);
    for (const name of ["attack", "gains", "force"])
      if (!Number.isSafeInteger(rams[name]) || rams[name] < 1)
        problems.push(`${at}: ${name} ${rams[name]} is not a positive integer`);
  }
  if (bounces !== undefined && (roll || blast || crash || topples))
    problems.push(`${at}: what throws back stays where it is and does no harm`);
  if (topples) {
    if (roll || blast || breaks || crash || lever || loot || captive || burns || fires || booms)
      problems.push(`${at}: a column only falls over`);
    for (const name of ["reach", "attack"])
      if (!Number.isSafeInteger(topples[name]) || topples[name] < 1)
        problems.push(`${at}: ${name} ${topples[name]} is not a positive integer`);
  }
  if (lever && (roll || blast)) problems.push(`${at}: a lever neither rolls nor goes off`);
  if (loot) {
    if (roll || blast || breaks || crash || lever || burns) problems.push(`${at}: a chest does nothing else`);
    if (Object.keys(loot).length === 0) problems.push(`${at}: the chest is empty`);
    problems.push(...checkAmounts(`${at}: loot`, loot, resources));
  }
  if (captive) {
    if (roll || blast || breaks || crash || lever || loot || burns)
      problems.push(`${at}: who holds a captive does nothing else`);
    if (!Number.isSafeInteger(captive.health) || captive.health < 1 || captive.health > 100)
      problems.push(`${at}: a captive with ${captive.health} % health`);
    // Otherwise only one of two sides could free anybody
    for (const { id: faction, neutral } of factions) {
      const unit = captive.units[faction];
      if (!neutral && !units.some((one) => one.id === unit))
        problems.push(`${at}: no captive for "${faction}", or an unknown unit`);
    }
  }
  if (fires) {
    if (roll || blast || lever || loot || captive) problems.push(`${at}: an engine only shoots`);
    for (const name of ["reach", "attack"])
      if (!Number.isSafeInteger(fires[name]) || fires[name] < 1)
        problems.push(`${at}: ${name} ${fires[name]} is not a positive integer`);
    if (fires.leaves === id) problems.push(`${at}: an engine that never runs out`);
    if (!obstacles.some((one) => one.id === fires.leaves))
      problems.push(`${at}: leaves the unknown obstacle "${fires.leaves}"`);
  }
  if (!Number.isSafeInteger(rallies) || rallies < 0 || rallies > 100)
    problems.push(`${at}: rallies ${rallies} is not a percentage from 0 to 100`);
  if (soothes !== undefined && (!Number.isSafeInteger(soothes) || soothes < 1))
    problems.push(`${at}: soothes ${soothes} is not a positive integer`);
  if (holds) {
    if (roll || blast || breaks || lever || loot || captive || burns || fires || booms || topples || spins)
      problems.push(`${at}: a dam only holds the water back`);
    if (!terrain.some(({ fills }) => fills)) problems.push(`${at}: no ground that the water could fill`);
  }
  if (tethers) {
    if (roll || blast || breaks || crash || lever || loot || captive || burns || fires || booms || topples)
      problems.push(`${at}: a post only holds its bridge`);
    if (!terrain.some(({ hangs }) => hangs)) problems.push(`${at}: no bridge that it could hold`);
  }
  if (swarms !== undefined) {
    if (roll || blast || breaks || crash || lever || loot || captive || burns || fires || booms || topples)
      problems.push(`${at}: a beehive does nothing else`);
    // Otherwise nobody would ever get rid of them
    if (!terrain.some(({ wet }) => wet)) problems.push(`${at}: no water that drives bees off`);
  }
  if (rides) {
    if (roll || blast || breaks || crash || lever || loot || captive || burns || fires || booms || topples)
      problems.push(`${at}: a cart only follows its rails`);
    for (const name of ["attack", "gains"])
      if (!Number.isSafeInteger(rides[name]) || rides[name] < 1)
        problems.push(`${at}: ${name} ${rides[name]} is not a positive integer`);
    if (!terrain.some(({ guides }) => guides)) problems.push(`${at}: no rails that it could follow`);
  }
  if (spins) {
    if (roll || blast || breaks || lever || loot || captive || burns || fires || booms || topples)
      problems.push(`${at}: a turntable only turns`);
    if (spins.leaves === id) problems.push(`${at}: a turntable that never wears out`);
    if (!obstacles.some((one) => one.id === spins.leaves))
      problems.push(`${at}: leaves the unknown obstacle "${spins.leaves}"`);
  }
  if (booms) {
    if (roll || blast || lever || loot || captive || fires) problems.push(`${at}: a gong only sounds`);
    for (const name of ["radius", "force"])
      if (!Number.isSafeInteger(booms[name]) || booms[name] < 1)
        problems.push(`${at}: ${name} ${booms[name]} is not a positive integer`);
    if (booms.leaves === id) problems.push(`${at}: a gong that never breaks`);
    if (!obstacles.some((one) => one.id === booms.leaves))
      problems.push(`${at}: leaves the unknown obstacle "${booms.leaves}"`);
  }
  const uses = [
    roll,
    blast,
    breaks,
    lever,
    loot,
    captive,
    burns,
    fires,
    booms,
    topples,
    spins,
    holds,
    tethers,
    yields,
    carried,
  ];
  if (carried && uses.filter((one) => one !== undefined).length > 1)
    problems.push(`${at}: a banner is only carried`);
  if (yields) {
    const others = uses.filter((one) => one !== undefined && one !== yields);
    if (others.length > 0) problems.push(`${at}: a gate only gives way`);
    const seen = new Set([id]);
    for (let next = yields; next?.leaves !== undefined; ) {
      const after = obstacles.find((one) => one.id === next.leaves);
      if (!after?.yields) problems.push(`${at}: leaves "${next.leaves}", which is no gate`);
      if (seen.has(next.leaves)) problems.push(`${at}: a gate that never breaks`);
      if (!after?.yields || seen.has(next.leaves)) break;
      seen.add(next.leaves);
      next = after.yields;
    }
  }
  if ((shines || mirrors) && [...uses, rides, swarms, bounces].some((one) => one !== undefined))
    problems.push(`${at}: lamps and mirrors do nothing else`);
  if (shines && mirrors) problems.push(`${at}: a lamp is no mirror`);
  if (shines && !(Number.isSafeInteger(shines.to) && shines.to >= 0 && shines.to < 6))
    problems.push(`${at}: shines to ${shines.to}`);
  if (shines && !(Number.isSafeInteger(shines.harm) && shines.harm > 0))
    problems.push(`${at}: harm ${shines.harm} is not a positive integer`);
  if (mirrors) {
    // With an even one there would be beams that pass along it
    if (![1, 3, 5].includes(mirrors.axis)) problems.push(`${at}: axis ${mirrors.axis}`);
    const next = obstacles.find((one) => one.id === mirrors.next)?.mirrors;
    if (!next || next.axis === mirrors.axis)
      problems.push(`${at}: turns into "${mirrors.next}", which is not the same mirror in another way`);
  }
  if (sands) {
    const back = obstacles.find((one) => one.id === sands.leaves)?.sands;
    if (back?.leaves !== id || !back.backwards === !sands.backwards)
      problems.push(`${at}: turns into "${sands.leaves}", which is not the same glass the other way round`);
  }
  if (fuse) {
    if (!blast || !roll) problems.push(`${at}: a fuse needs a blast, and something that rolls`);
    const lit = obstacles.find((one) => one.id === fuse.lights);
    if (fuse.lights && (!lit?.fuse || lit.fuse.lights || lit.roll !== roll))
      problems.push(`${at}: turns into "${fuse.lights}", which is not the same thing with a burning fuse`);
    if (lit && JSON.stringify(lit.blast) !== JSON.stringify(blast))
      problems.push(`${at}: "${fuse.lights}" has another blast`);
  }
  if (pricks?.leaves !== undefined && !obstacles.find((one) => one.id === pricks.leaves)?.pricks)
    problems.push(`${at}: turns into "${pricks.leaves}", which is no doll`);
  if (serves) {
    const { rallies: percent, turns, side } = serves;
    if (!Number.isSafeInteger(percent) || percent < 1 || percent > 100)
      problems.push(`${at}: serves with ${percent} %`);
    if (side && turns[side] !== id)
      problems.push(`${at}: serves the ${side}, but turns into "${turns[side]}"`);
    for (const one of ["attacker", "defender"]) {
      const then = obstacles.find((other) => other.id === turns[one])?.serves;
      if (then?.side !== one || then.radius !== serves.radius || then.rallies !== percent)
        problems.push(`${at}: turns into "${turns[one]}", which is not the same totem for the ${one}`);
    }
  }
  if (swells) {
    if (!rams) problems.push(`${at}: only what rolls and rams can grow`);
    const seen = new Set([id]);
    for (let next = swells.into; next !== undefined; ) {
      const after = obstacles.find((one) => one.id === next)?.swells;
      if (!after) problems.push(`${at}: grows into "${next}", which is no snowball`);
      if (seen.has(next)) problems.push(`${at}: never stops growing`);
      if (!after || seen.has(next)) break;
      seen.add(next);
      next = after.into;
    }
  }
  if (hurls && !obstacles.some((one) => one.id === hurls.leaves))
    problems.push(`${at}: unknown obstacle "${hurls.leaves}"`);
  if (punches && !obstacles.some((one) => one.id === punches.leaves))
    problems.push(`${at}: unknown obstacle "${punches.leaves}"`);
  if (pelts && !obstacles.some((one) => one.id === pelts.leaves))
    problems.push(`${at}: unknown obstacle "${pelts.leaves}"`);
  for (const { leaves } of [reels, spices].filter((one) => one))
    if (leaves === id || !obstacles.some((one) => one.id === leaves))
      problems.push(`${at}: leaves "${leaves}", which is no other obstacle`);
  if (naps && (naps.leaves === id || !obstacles.some((one) => one.id === naps.leaves)))
    problems.push(`${at}: leaves "${naps.leaves}", which is no other obstacle`);
  if (spills) {
    const ground = terrain.find((one) => one.id === spills.to);
    // Nobody may be hurt or lost only because the ground below them has changed
    if (!ground?.slippery || ground.moveCost === null || ground.harm || ground.leads || ground.gives)
      problems.push(`${at}: spills "${spills.to}", which is no ground to slide on`);
  }
  if (spares) {
    if ([...uses, rides, swarms, bounces, hurls, punches, snaps].some((one) => one !== undefined))
      problems.push(`${at}: a scapegoat does nothing else`);
    if ((spares.leaves === undefined) === (spares.butts === undefined))
      problems.push(`${at}: puts up with it or has had enough, not both`);
    // One patient goat after the other, until one has had enough
    const seen = new Set([id]);
    for (let next = spares.leaves; next !== undefined; ) {
      const after = obstacles.find((one) => one.id === next)?.spares;
      if (!after) problems.push(`${at}: turns into "${next}", which is no scapegoat`);
      if (seen.has(next)) problems.push(`${at}: never has enough`);
      if (!after || seen.has(next)) break;
      seen.add(next);
      next = after.leaves;
    }
  }
  if (snaps && digests !== undefined) problems.push(`${at}: bites or chews, not both`);
  if (snaps || digests !== undefined) {
    // Except to burn down
    const others = [...uses.filter((one) => one !== burns), rides, swarms, bounces, hurls];
    if (others.some((one) => one !== undefined)) problems.push(`${at}: a plant does nothing else`);
    // Round and round, or it would never be hungry again
    const seen = new Set();
    for (let name = id; ; ) {
      seen.add(name);
      const one = obstacles.find((other) => other.id === name);
      const next = one?.snaps?.leaves ?? one?.digests;
      if (next === undefined) problems.push(`${at}: "${name}" is no plant`);
      if (next === undefined || next === id) break;
      if (seen.has(next)) problems.push(`${at}: is never hungry again`);
      if (seen.has(next)) break;
      name = next;
    }
    if (![...seen].some((name) => obstacles.find((other) => other.id === name)?.snaps))
      problems.push(`${at}: never bites`);
  }
  if (dozes) {
    if ([...uses, rides, swarms, bounces].some((one) => one !== undefined))
      problems.push(`${at}: a sleeper does nothing else`);
    problems.push(...checkBurn(at, dozes.breath?.burn));
    // Each of them once until one breathes, or it would never wake up
    const seen = new Set();
    for (let [name, next] = [id, dozes]; !next.breath; ) {
      seen.add(name);
      name = next.leaves;
      const after = obstacles.find((one) => one.id === name)?.dozes;
      if (!after) problems.push(`${at}: turns into "${name}", which does not sleep`);
      else if (after.radius !== dozes.radius) problems.push(`${at}: "${name}" hears further or less far`);
      if (seen.has(name)) problems.push(`${at}: never wakes up`);
      if (!after || seen.has(name)) break;
      next = after;
    }
    if (dozes.breath && !obstacles.find((one) => one.id === dozes.leaves)?.dozes)
      problems.push(`${at}: turns into "${dozes.leaves}", which does not sleep`);
  }
  if (lever && lever[0] === lever[1]) problems.push(`${at}: lever changes nothing`);
  for (const one of lever ?? []) {
    const ground = terrain.find((entry) => entry.id === one);
    if (!ground) problems.push(`${at}: lever names unknown terrain "${one}"`);
    // Otherwise it could trap a squad, or take it out without a way to see it coming
    else if (ground.moveCost === null) problems.push(`${at}: nobody can stand on "${one}"`);
  }
  return problems;
}

function checkBurn(at, burn) {
  return ["harm", "rounds"].flatMap((name) =>
    !burn || (Number.isSafeInteger(burn[name]) && burn[name] > 0)
      ? []
      : [`${at}: burn.${name} ${burn[name]} is not a positive integer`],
  );
}

// The catalogue: checks of the values, and the texts besides "module.<name>"
const MODULES = {
  terrainCycle: { check: checkCycle, texts: ["begins", "ends"] },
  neutralSpawns: { check: checkSpawns, texts: ["appear"] },
  ritual: { check: checkRitual, texts: [] },
};

function checkModules({ modules, ...pack }) {
  const names = modules.map(({ module }) => module);
  return modules.flatMap((def, index) => {
    const at = `module.${def.module}`;
    if (!Object.hasOwn(MODULES, def.module)) return [`${at} is not in the catalogue`];
    if (names.indexOf(def.module) !== index) return [`${at} is there twice`];
    return MODULES[def.module].check(at, def, pack, names);
  });
}

function checkCycle(at, { first, every, days, height, rise = 1, most = MAX_HEIGHT, to, harm }, pack) {
  const problems = [];
  for (const [name, value, least] of [
    ["first", first, 2],
    ["days", days, 1],
    ["every", every, days + 1],
    ["height", height, 0],
    ["rise", rise, 1],
    ["most", most, height],
    ["harm", harm, 0],
  ]) {
    if (!Number.isSafeInteger(value) || value < least)
      problems.push(`${at}: ${name} ${value} is not an integer of at least ${least}`);
  }
  for (const id of Object.entries(to).flat()) {
    if (!pack.terrain.some((entry) => entry.id === id)) problems.push(`${at} names unknown terrain "${id}"`);
  }
  for (const { id, grounds, legend } of pack.worlds) {
    // Someone can be fought on the changed ground too
    for (const terrain of Object.values(legend)) {
      if (to[terrain] && !grounds[to[terrain]])
        problems.push(`${at}: world.${id} has no battle map for "${to[terrain]}"`);
    }
  }
  return problems;
}

function checkSpawns(at, { count, guarded, finds, faction, armies, reward }, pack, modules) {
  const problems = checkAmounts(`${at}: reward`, reward, pack.resources);
  if (!modules.includes("terrainCycle")) problems.push(`${at}: needs the module terrainCycle`);
  if (!Number.isSafeInteger(count) || count < 1)
    problems.push(`${at}: count ${count} is not a positive integer`);
  if (!Number.isSafeInteger(guarded) || guarded < 0 || guarded > count)
    problems.push(`${at}: guarded ${guarded} is not an integer from 0 to ${count}`);
  if (finds.length === 0) problems.push(`${at}: nothing to find`);
  for (const id of finds) {
    if (!pack.finds.some((find) => find.id === id)) problems.push(`${at}: unknown find "${id}"`);
  }
  if (!pack.factions.some(({ id, neutral }) => id === faction && neutral))
    problems.push(`${at}: "${faction}" is not a neutral faction`);
  if (guarded > 0 && armies.length === 0) problems.push(`${at}: no armies`);
  for (const [index, army] of armies.entries()) {
    if (army.length === 0) problems.push(`${at}: army ${index + 1} is empty`);
    for (const id of army) {
      if (!pack.units.some((unit) => unit.id === id)) problems.push(`${at}: unknown unit "${id}"`);
    }
  }
  return problems;
}

function checkRitual(at, { outposts, hold, days }, pack) {
  const problems = [];
  for (const id of outposts) {
    if (!pack.outposts.some((outpost) => outpost.id === id)) problems.push(`${at}: unknown outpost "${id}"`);
  }
  for (const [name, value] of Object.entries({ hold, days })) {
    if (!Number.isSafeInteger(value) || value < 1)
      problems.push(`${at}: ${name} ${value} is not a positive integer`);
  }
  for (const world of pack.worlds) {
    const places = world.outposts.filter(({ outpost }) => outposts.includes(outpost)).length;
    if (places < hold) problems.push(`${at}: world.${world.id} has only ${places} places for it`);
  }
  return problems;
}

const moduleKeys = ({ modules }) =>
  modules.flatMap(({ module }) => [
    `module.${module}`,
    ...(MODULES[module]?.texts ?? []).map((part) => `module.${module}.${part}`),
  ]);

const PATHS = ["war", "magic", "world"];

function checkSkill({ id, faction, path, income, ...values }, pack) {
  const at = `skill.${id}`;
  const problems = checkAmounts(`${at}: income`, income, pack.resources);
  if (!pack.heroes.some((hero) => hero.faction === faction))
    problems.push(`${at}: no hero of "${faction}" can learn it`);
  if (!PATHS.includes(path)) problems.push(`${at}: unknown path "${path}"`);
  if (!income && Object.keys(values).length === 0) problems.push(`${at}: does nothing`);
  for (const [name, value] of Object.entries(values)) {
    if (!Number.isSafeInteger(value) || value < 1)
      problems.push(`${at}: ${name} ${value} is not a positive integer`);
  }
  return problems;
}

function checkFind({ id, choices }, pack) {
  const at = `find.${id}`;
  const problems = [];
  if (choices.length < 2 || choices.length > 3)
    problems.push(`${at}: ${choices.length} choices, allowed: 2–3`);
  if (new Set(choices.map((choice) => choice.id)).size < choices.length)
    problems.push(`${at}: a choice is there twice`);
  // Whoever has nothing left must not stand there in vain
  if (!choices.some(({ cost, joins }) => !cost && !joins))
    problems.push(`${at}: no choice is open to everyone`);
  const players = pack.factions.filter(({ neutral }) => !neutral);
  for (const { id: name, cost, give, joins, ...values } of choices) {
    const where = `${at}.${name}`;
    if (!ID.test(name) || name === "text") problems.push(`${where}: not a name for a choice`);
    problems.push(...checkAmounts(`${where}: cost`, cost, pack.resources));
    problems.push(...checkAmounts(`${where}: give`, give, pack.resources));
    if (!give && !joins && !values.heal && !values.experience && !values.reveal)
      problems.push(`${where}: brings nothing`);
    for (const [key, value] of Object.entries(values)) {
      const most = key === "heal" || key === "hurt" ? 100 : Number.MAX_SAFE_INTEGER;
      if (!Number.isSafeInteger(value) || value < 1 || value > most)
        problems.push(`${where}: ${key} ${value} is not allowed`);
    }
    for (const { id: faction } of joins ? players : []) {
      if (!pack.units.some((unit) => unit.id === joins[faction]))
        problems.push(`${where}: nobody joins "${faction}"`);
    }
  }
  return problems;
}

const findKeys = ({ finds }) =>
  finds.flatMap(({ id, choices }) => [
    `find.${id}.text`,
    ...choices.map((choice) => `find.${id}.${choice.id}`),
  ]);

const BRANCHES = ["economy", "military", "lore"];

function checkBuilding(building, pack) {
  const { id, faction, branch, cost, days, needs, extends: base, income, recruits = [], militia } = building;
  const at = `building.${id}`;
  const problems = [
    ...checkAmounts(`${at}: cost`, cost, pack.resources),
    ...checkAmounts(`${at}: income`, income, pack.resources),
  ];
  if (!pack.factions.some((entry) => entry.id === faction))
    problems.push(`${at}: unknown faction "${faction}"`);
  if (!BRANCHES.includes(branch)) problems.push(`${at}: unknown branch "${branch}"`);
  if (!Number.isSafeInteger(days) || days < 1) problems.push(`${at}: days ${days} is not a positive integer`);
  if (needs && !pack.buildings.some((other) => other.id === needs && other.faction === faction))
    problems.push(`${at}: needs the unknown building "${needs}"`);
  if (base) {
    const other = pack.buildings.find((entry) => entry.id === base && entry.faction === faction);
    if (!other) problems.push(`${at}: extends the unknown building "${base}"`);
    if (other?.extends) problems.push(`${at}: "${base}" is an extension itself`);
    if (needs) problems.push(`${at}: an extension has no other needs`);
    if (militia) problems.push(`${at}: an extension adds no city watch`);
  }
  for (const unit of militia ? [...recruits, militia] : recruits) {
    if (!pack.units.some((entry) => entry.id === unit)) problems.push(`${at}: unknown unit "${unit}"`);
  }
  for (const name of ["heal", "sight", "march"]) {
    const value = building[name];
    if (value !== undefined && (!Number.isSafeInteger(value) || value < 1))
      problems.push(`${at}: ${name} ${value} is not a positive integer`);
  }
  return problems;
}

function checkAmounts(at, amounts = {}, resources) {
  return Object.entries(amounts).flatMap(([resource, amount]) => [
    ...(resources.some(({ id }) => id === resource) ? [] : [`${at} names unknown resource "${resource}"`]),
    ...(Number.isSafeInteger(amount) && amount >= 0 ? [] : [`${at}.${resource} ${amount} is not an integer`]),
  ]);
}

function checkUpheaval(at, upheaval, terrain) {
  if (!upheaval) return [];
  const { radius, to, burn } = upheaval;
  const problems = checkBurn(`${at}: upheaval`, burn);
  if (!Number.isSafeInteger(radius) || radius < 1) problems.push(`${at}: upheaval.radius ${radius}`);
  if ((to === undefined) === (burn === undefined))
    problems.push(`${at}: upheaval needs either "to" or "burn"`);
  const ground = terrain.find(({ id }) => id === to);
  if (to !== undefined && !ground) problems.push(`${at}: upheaval names unknown terrain "${to}"`);
  // Otherwise it could shut somebody in
  else if (ground?.moveCost === null) problems.push(`${at}: nobody can stand on "${to}"`);
  return problems;
}

function checkUnit(
  at,
  {
    id: _,
    upkeep: __,
    cost: ___,
    evolves: ____,
    talent: _____,
    moveCosts = {},
    abilities = [],
    steady: ______,
    firewalks: _______,
    fireproof: ________,
    charge,
    fervour,
    upheaval,
    omen,
    ...values
  },
  pack,
) {
  const { terrain } = pack;
  const problems = [
    ...checkAbilities(at, abilities, pack, abilitiesFor(values.tier)),
    ...checkCharge(at, charge),
    ...checkCharge(at, fervour, "fervour"),
    ...checkUpheaval(at, upheaval, terrain),
  ];
  for (const [name, value] of Object.entries(omen ?? {}))
    if (!Number.isSafeInteger(value) || value < 1) problems.push(`${at}: omen.${name} ${value}`);
  for (const [on, cost] of Object.entries(moveCosts)) {
    if (!terrain.some((entry) => entry.id === on))
      problems.push(`${at}: moveCosts names unknown terrain "${on}"`);
    if (!Number.isSafeInteger(cost) || cost < 1)
      problems.push(`${at}: moveCosts.${on} ${cost} is not a positive integer`);
  }
  for (const [name, value] of Object.entries(values)) {
    const least = name === "armour" ? 0 : 1;
    if (!Number.isSafeInteger(value) || value < least)
      problems.push(`${at}: ${name} ${value} is not an integer of at least ${least}`);
  }
  return problems;
}

function checkCharge(at, charge, called = "charge") {
  return Object.entries(charge ?? {}).flatMap(([name, value]) =>
    Number.isSafeInteger(value) && value >= 1
      ? []
      : [`${at}: ${called}.${name} ${value} is not a positive integer`],
  );
}

const MAX_SPELLS = 2;

function checkHero({ faction, spells, ...unit }, pack) {
  const at = `hero.${unit.id}`;
  const problems = [...checkUnit(at, unit, pack), ...checkAmounts(`${at}: cost`, unit.cost, pack.resources)];
  if (!pack.factions.some(({ id }) => id === faction)) problems.push(`${at}: unknown faction "${faction}"`);
  if (spells.length < 1 || spells.length > MAX_SPELLS)
    problems.push(`${at}: ${spells.length} spells, allowed: 1–${MAX_SPELLS}`);
  for (const id of spells) {
    const spell = pack.spells.find((entry) => entry.id === id);
    if (!spell) problems.push(`${at}: unknown spell "${id}"`);
    else if (spell.cost > unit.power) problems.push(`${at}: never has the power for "${id}"`);
  }
  return problems;
}

// Values of each ability that are positive integers, besides `range`
const ABILITIES = {
  pull: ["distance"],
  push: ["distance"],
  changeTerrain: [],
  shield: ["amount"],
  heal: ["amount"],
  poison: ["amount", "turns"],
  stun: [],
  summon: [],
  scare: ["distance"],
  darken: ["radius", "rounds"],
  blast: ["radius", "attack"],
  barrier: ["rounds"],
  trap: ["harm"],
  raise: ["rounds"],
  rouse: ["percent"],
  ward: ["hits"],
  ignite: ["attacks", "harm"],
  chill: ["attacks"],
};
const MAX_ABILITIES = 2;
// Whoever is a merger of mergers has one more (GAME_DESIGN §6)
const abilitiesFor = (tier = 0) => MAX_ABILITIES + (tier > 1 ? 1 : 0);

function checkAbilities(unit, abilities, pack, most = MAX_ABILITIES) {
  const problems = [];
  if (abilities.length > most) problems.push(`${unit}: ${abilities.length} abilities, allowed: ${most}`);
  abilities.forEach((ability, index) => {
    const at = `${unit}: ability ${index}`;
    problems.push(...checkEffect(at, ability, pack));
    const { reload = 1 } = ability;
    // Or two of them could take turns with the same enemy for a whole battle
    if (ability.use === "stun" && !ability.reload) problems.push(`${at} (stun): needs a reload`);
    if (!Number.isSafeInteger(reload) || reload < 1)
      problems.push(`${at} (${ability.use}): reload ${reload} is not a positive integer`);
  });
  return problems;
}

// One entry of the catalogue, as an ability or as a spell
function checkEffect(where, ability, { terrain, obstacles = [], units = [] }) {
  const at = `${where} (${ability.use})`;
  if (!Object.hasOwn(ABILITIES, ability.use)) return [`${at} is not in the catalogue`];
  const problems = [];
  for (const name of ABILITIES[ability.use]) {
    if (!Number.isSafeInteger(ability[name]) || ability[name] < 1)
      problems.push(`${at}: ${name} ${ability[name]} is not a positive integer`);
  }
  problems.push(...checkBurn(at, ability.burn));
  const { range = 0 } = ability;
  if (!Number.isSafeInteger(range) || range < 0)
    problems.push(`${at}: range ${range} is not an integer of at least 0`);
  if (
    ["barrier", "raise"].includes(ability.use) &&
    (!Number.isSafeInteger(ability.spread) || ability.spread < 0)
  )
    problems.push(`${at}: spread ${ability.spread} is not an integer of at least 0`);
  if (ability.use === "raise") {
    const raised = obstacles.find(({ id }) => id === ability.obstacle);
    if (!raised) problems.push(`${at} names unknown obstacle "${ability.obstacle}"`);
    // It would no longer be where it crumbles
    else if (raised.roll) problems.push(`${at}: "${ability.obstacle}" rolls`);
  }
  if (ability.use === "summon" && !units.some(({ id }) => id === ability.unit))
    problems.push(`${at} names unknown unit "${ability.unit}"`);
  // Otherwise no hex is far enough away to be a target
  if (ability.use === "blast" && range <= ability.radius)
    problems.push(`${at}: range ${range} is not larger than radius ${ability.radius}`);
  if (ability.use !== "changeTerrain") return problems;
  if (ability.from.length === 0) problems.push(`${at}: from is empty`);
  for (const id of [...ability.from, ability.to]) {
    if (!terrain.some((entry) => entry.id === id)) problems.push(`${at} names unknown terrain "${id}"`);
  }
  return problems;
}

function checkMap(map, terrainIds, obstacleIds, at = `map.${map.id}`) {
  const problems = [];
  for (const [letter, terrain] of Object.entries(map.legend)) {
    if (!/^[a-z]$/.test(letter)) problems.push(`${at}: legend "${letter}" is not a single lower case letter`);
    if (!terrainIds.has(terrain))
      problems.push(`${at}: legend "${letter}" names unknown terrain "${terrain}"`);
  }
  if (map.rows.length === 0) problems.push(`${at}: no rows`);
  const width = map.rows[0]?.split(" ").length;
  map.rows.forEach((row, index) => {
    const tokens = row.split(" ");
    if (tokens.length !== width)
      problems.push(`${at}, row ${index}: ${tokens.length} hexes, expected ${width}`);
    for (const token of tokens) {
      const known = /^[a-z]\d$/.test(token) && Object.hasOwn(map.legend, token[0]);
      if (!known || Number(token[1]) > MAX_HEIGHT) {
        problems.push(`${at}, row ${index}: "${token}" is not a legend letter + height 0–${MAX_HEIGHT}`);
      }
    }
  });
  const taken = new Set();
  for (const { obstacle, column, row } of map.obstacles ?? []) {
    const place = `${column}, ${row}`;
    if (!obstacleIds.has(obstacle)) problems.push(`${at}: unknown obstacle "${obstacle}"`);
    if (!map.rows[row]?.split(" ")[column]) problems.push(`${at}: ${obstacle} on ${place} is beside the map`);
    if (taken.has(place)) problems.push(`${at}: two obstacles on ${place}`);
    taken.add(place);
  }
  return problems;
}

function checkStrikes(strikes, { terrain }) {
  if (!strikes) return [];
  const { from, until, count, size, harm, to } = strikes;
  const isRange = ([least, most]) =>
    Number.isSafeInteger(least) && Number.isSafeInteger(most) && 1 <= least && least <= most;
  const ground = terrain.find(({ id }) => id === to);
  return [
    ...(isRange([from, until]) ? [] : [`stones from round ${from} to ${until}`]),
    ...(isRange(count) && isRange(size) ? [] : ["stones without a number"]),
    ...(Number.isSafeInteger(harm) && harm > 0 ? [] : [`stones with harm ${harm}`]),
    ...(ground?.moveCost && !ground.harm ? [] : [`stones turn the ground into "${to}"`]),
  ];
}

function checkRhythm({ rhythm, ground, features }, { terrain }) {
  if (!rhythm) return [];
  const { every, swap } = rhythm;
  const there = [ground, ...features.flatMap((one) => [one.terrain, one.turned])];
  return [
    ...(Number.isSafeInteger(every) && every >= 1 ? [] : [`changes after ${every} rounds`]),
    ...(swap[0] !== swap[1] && swap.every((id) => terrain.find((one) => one.id === id)?.moveCost)
      ? []
      : [`"${swap[0]}" and "${swap[1]}" cannot change places`]),
    ...(swap.some((id) => there.includes(id)) ? [] : ["nothing on it can change"]),
  ];
}

function checkCaptains(captains) {
  return !captains || (Number.isSafeInteger(captains.shield) && captains.shield >= 0)
    ? []
    : [`captains with shield ${captains.shield}`];
}

// One way to win besides the usual one, and a guest whom the pack knows
function checkBoardTask({ task, circle, captains, reserves }, { units, obstacles = [] }) {
  if (!task) return [];
  const problems = circle || captains || reserves ? ["a task and another way to win, or reserves"] : [];
  if (!["attacker", "defender"].includes(task.side)) problems.push(`a task for "${task.side}"`);
  if (task.kind === "escort" && !units.some(({ id }) => id === task.unit))
    problems.push(`the unknown guest "${task.unit}"`);
  if (task.kind === "hold" && !(Number.isSafeInteger(task.rounds) && task.rounds > 0))
    problems.push(`hold for ${task.rounds} rounds`);
  const known = (wanted) => obstacles.find(({ id }) => id === wanted);
  if (task.kind === "raze" && !known(task.gate)?.yields) problems.push(`"${task.gate}" is no gate`);
  if (task.kind === "raze" && !known(task.wall)) problems.push(`the unknown wall "${task.wall}"`);
  if (task.kind === "fetch" && !known(task.thing)?.carried)
    problems.push(`"${task.thing}" cannot be carried`);
  return problems;
}

function checkReserves(reserves) {
  if (!reserves) return [];
  const { from, part } = reserves;
  return [from, part].every((one) => Number.isSafeInteger(one) && one >= 2)
    ? []
    : [`one of ${part} comes in round ${from}`];
}

function checkMist(mist) {
  // With a sight of 1 nobody could use what needs a distance, such as a blast
  return !mist ||
    (Number.isSafeInteger(mist.every) &&
      mist.every >= 1 &&
      Number.isSafeInteger(mist.sight) &&
      mist.sight >= 2)
    ? []
    : [`mist after ${mist.every} rounds with a sight of ${mist.sight}`];
}

function checkWind(wind) {
  if (!wind) return [];
  const { every, force, blows } = wind;
  const isWay = (to) => Number.isSafeInteger(to) && to >= 0 && to < 6;
  return [
    ...([every, force].every((one) => Number.isSafeInteger(one) && one >= 1)
      ? []
      : [`wind after ${every} rounds with force ${force}`]),
    // Otherwise it would help one of the two sides
    ...(blows.length > 0 &&
    blows.length % 2 === 0 &&
    blows.every((to, index) => isWay(to) && (index % 2 === 0 || to === (blows[index - 1] + 3) % 6))
      ? []
      : [`wind that is not turned around each time: ${blows}`]),
  ];
}

// Such a board never fails, it only becomes emptier than it was meant to be
function checkBoard(board, pack) {
  const at = `map.${board.id}`;
  const { columns, rows, ground, features, circle } = board;
  if (![columns, rows].every((size) => Number.isSafeInteger(size) && size >= 2 && size <= MAX_BOARD))
    return [`${at}: ${columns} × ${rows} hexes`];
  if (rows % 2 !== 0) return [`${at}: ${rows} rows, but only an even number is fair`];
  const isRange = ([from, to], least, most) =>
    Number.isSafeInteger(from) && Number.isSafeInteger(to) && least <= from && from <= to && to <= most;
  const cost = (id) => pack.terrain.find((terrain) => terrain.id === id)?.moveCost;
  const problems = [];
  if (circle && !(Number.isSafeInteger(circle.points) && circle.points > 0))
    problems.push(`${at}: circle with ${circle.points} points`);
  if (circle?.apart && rows < 10) problems.push(`${at}: three circles need ten rows`);
  problems.push(...checkCaptains(board.captains).map((problem) => `${at}: ${problem}`));
  problems.push(...checkStrikes(board.strikes, pack).map((problem) => `${at}: ${problem}`));
  problems.push(...checkRhythm(board, pack).map((problem) => `${at}: ${problem}`));
  problems.push(...checkReserves(board.reserves).map((problem) => `${at}: ${problem}`));
  if (board.reserves && board.captains) problems.push(`${at}: captains could be among the reserves`);
  problems.push(...checkBoardTask(board, pack).map((problem) => `${at}: ${problem}`));
  problems.push(...checkWind(board.wind).map((problem) => `${at}: ${problem}`));
  problems.push(...checkMist(board.mist).map((problem) => `${at}: ${problem}`));
  if (!cost(ground)) problems.push(`${at}: nobody can stand on "${ground}"`);
  // A dry bed is as good as the current that it will be
  const groundOf = (id) => pack.terrain.find((terrain) => terrain.id === id);
  const flowsOf = (id) =>
    groundOf(id)?.slips ?? groundOf(id)?.spouts ?? groundOf(groundOf(id)?.fills ?? id)?.flows;
  for (const feature of features) {
    const { terrain, obstacle, height, turned, carries, count, size = [1, 1], columns: where } = feature;
    if (feature.stamp) {
      problems.push(...checkStamp(feature, pack).map((problem) => `${at}: ${problem}`));
      if (!isRange(count, 0, MAX_BOARD)) problems.push(`${at}: count ${count}`);
      if (!isRange(where, ZONE, Math.floor((columns - 1) / 2))) problems.push(`${at}: columns ${where}`);
      continue;
    }
    const name = `${at}: ${terrain ?? obstacle}`;
    const known = terrain ? cost(terrain) !== undefined : pack.obstacles?.some(({ id }) => id === obstacle);
    if (!known) problems.push(`${name} is unknown`);
    if (carries !== undefined && !pack.obstacles?.some(({ id }) => id === carries))
      problems.push(`${name} carries the unknown "${carries}"`);
    // Two levels are a cliff, and then somebody could be walled in
    if (height !== undefined && (height !== 1 || !cost(terrain))) problems.push(`${name}: height ${height}`);
    if (pack.terrain.find(({ id }) => id === terrain)?.leads) {
      const all = features.filter((other) => other.terrain === terrain);
      if (all.length > 1 || count[1] > 1 || size[1] > 1)
        problems.push(`${name}: more than two gates of a kind`);
    }
    if (groundOf(terrain)?.tosses && !(size[0] === 2 && size[1] === 2 && feature.apart))
      problems.push(`${name}: a seesaw has two ends, and no other one beside it (apart)`);
    // The other side sees the board turned half around: what flows forward for one has to do so for the other
    const [one, other] = [flowsOf(terrain), flowsOf(turned)];
    if ((one || turned) && !(one && other?.to === (one.to + 3) % 6 && other.distance === one.distance))
      problems.push(`${name}: "${turned}" is not the same current turned around`);
    if (!isRange(count, 0, MAX_BOARD)) problems.push(`${name}: count ${count}`);
    if (!isRange(size, 1, MAX_BOARD)) problems.push(`${name}: size ${size}`);
    // Closer to the edge the armies stand
    if (!isRange(where, ZONE, Math.floor((columns - 1) / 2))) problems.push(`${name}: columns ${where}`);
  }
  if (problems.length > 0) return problems;
  // What a stamp puts there counts for all kinds in it
  const single = features.flatMap(({ stamp, count, ...one }) =>
    stamp
      ? stamp.map(({ terrain, obstacle }) => ({ terrain: terrain, obstacle, count }))
      : [{ ...one, count }],
  );
  const kinds = new Set(single.map(({ terrain, obstacle }) => terrain ?? obstacle));
  const turnedOf = new Map(
    features.flatMap(({ terrain, turned, stamp }) =>
      stamp
        ? stamp.map((part) => [part.terrain ?? part.obstacle, part.turned?.terrain ?? part.turned?.obstacle])
        : [[terrain, turned]],
    ),
  );
  for (let seed = 0; seed < BOARD_SEEDS; seed++) {
    const drawn = drawBoard(pack, board, seed);
    const there = [
      ...[...drawn.board.values()].map(({ terrain }) => terrain),
      ...Object.values(drawn.obstacles),
    ];
    for (const kind of kinds) {
      const least = single
        .filter(({ terrain, obstacle }) => (terrain ?? obstacle) === kind)
        .reduce((sum, { count, size = [1, 1] }) => sum + 2 * count[0] * size[0], 0);
      if (there.filter((id) => id === kind || id === turnedOf.get(kind)).length < least)
        problems.push(`${at}: too little room for ${kind} (seed ${seed})`);
    }
  }
  return problems;
}

// Everything in it has to lie on a hex of its own, and what has a direction needs its counterpart for the other side
function checkStamp({ stamp }, { terrain, obstacles = [] }) {
  const problems = [];
  const has = (list, id) => id === undefined || list.some((one) => one.id === id);
  if (new Set(stamp.map(({ at }) => at.join())).size < stamp.length)
    problems.push("a stamp uses a hex twice");
  for (const { at, turned, ...put } of stamp) {
    if (!at.every(Number.isSafeInteger)) problems.push(`a stamp with a part at ${at}`);
    for (const one of [put, turned ?? {}])
      if (!has(terrain, one.terrain) || !has(obstacles, one.obstacle))
        problems.push(`a stamp with the unknown ${one.terrain ?? one.obstacle}`);
    if (put.terrain === undefined && put.obstacle === undefined) problems.push("a stamp with an empty part");
  }
  return problems;
}

// The rules refuse an impossible battle themselves
function checkBattle(battle, pack) {
  try {
    const { battle: begun } = battleGame(pack, battle, { controllers: {}, difficulty: "normal", seed: 0 });
    return [
      ...checkSunk(battle, begun, pack),
      ...checkTurncoats(battle),
      ...checkTask(battle, begun, pack),
      ...checkCircle(battle, begun),
      ...checkGuide(battle, pack),
    ];
  } catch (error) {
    return [`battle.${battle.id}: ${error.message}`];
  }
}

// Whoever has begun to sink stands where that happens, and is not lost yet
const checkSunk = ({ id }, battle, pack) =>
  battle.squads
    .filter(
      ({ hex, sunk }) =>
        sunk !== 0 && !(Number.isSafeInteger(sunk) && sunk > 0 && sunk < LOST && sinksAt(pack, battle, hex)),
    )
    .map(({ unit, sunk }) => `battle.${id}: ${unit} cannot begin with sunk ${sunk} there`);

function checkTurncoats({ id, turncoats, defender }) {
  if (!turncoats) return [];
  const { round, squads } = turncoats;
  const known = squads.length > 0 && squads.every((position) => defender.squads[position]);
  return round > 1 && Number.isSafeInteger(round) && known && new Set(squads).size < defender.squads.length
    ? []
    : [`battle.${id}: turncoats ${squads.join(", ")} in round ${round}`];
}

function checkCircle({ id, circle, captains, task }, battle) {
  if (!circle) return [];
  const problems = captains || task ? [`battle.${id}: a circle and something else to win by`] : [];
  if (!Number.isSafeInteger(circle.points) || circle.points < 1)
    problems.push(`battle.${id}: ${circle.points} points`);
  const missing = circle.at.filter(({ column, row }) => !battle.board[hexKey(fromOffset(column, row))]);
  if (circle.at.length === 0 || missing.length > 0)
    problems.push(`battle.${id}: a circle that is not on the board`);
  return problems;
}

// Nobody can win by arriving where nobody can stand
function checkTask({ id, captains, task }, battle, pack) {
  if (!task) return [];
  const problems = captains ? [`battle.${id}: a task and captains`] : [];
  if (task.kind === "hold")
    return Number.isSafeInteger(task.rounds) && task.rounds > 0
      ? problems
      : [...problems, `battle.${id}: hold for ${task.rounds} rounds`];
  if (task.kind === "raze") {
    const gives = (key) => pack.obstacles?.some((one) => one.id === battle.obstacles[key] && one.yields);
    return battle.task.at.length > 0 && battle.task.at.every(gives)
      ? problems
      : [...problems, `battle.${id}: a gate that nobody can break`];
  }
  if (task.kind === "fetch") {
    const carried = Object.values(battle.obstacles).filter(
      (one) => pack.obstacles.find((other) => other.id === one).carried,
    );
    if (carried.length !== 1) problems.push(`battle.${id}: ${carried.length} banners to fetch, not one`);
  }
  // Anybody can fetch it, so the first one stands for all
  const { unit } = battle.squads.find((squad) =>
    task.kind === "fetch" ? squad.side === task.side : squad.id === battle.task.squad,
  );
  const wrong = battle.task.to.filter((key) => {
    const field = battle.board[key];
    return !field || battle.obstacles[key] || !moveCostOf(pack, unit, field.terrain);
  });
  if (task.to.length === 0 || wrong.length === task.to.length)
    problems.push(`battle.${id}: ${unit} cannot arrive anywhere`);
  if (wrong.some((key) => !battle.board[key])) problems.push(`battle.${id}: the way leads past the board`);
  return problems;
}

// A tutorial that points past the board would confuse exactly those who know nothing yet
function checkGuide({ id, map, guide = [], practice, puzzle }, { maps }) {
  if (guide.length === 0) return [];
  const problems = practice || puzzle ? [`battle.${id}: a tutorial is neither a lesson nor a puzzle`] : [];
  const { rows } = maps.find((one) => one.id === map);
  const known = ["moveSquad", "attack", "useAbility", "hitObstacle", "endTurn"];
  for (const step of guide) {
    if (guide.filter((other) => other.id === step.id).length > 1)
      problems.push(`battle.${id}: step ${step.id} twice`);
    if (step.until !== undefined && !known.includes(step.until))
      problems.push(`battle.${id}: step ${step.id} waits for "${step.until}"`);
    for (const { column, row } of step.at ?? [])
      if (!rows[row]?.split(" ")[column])
        problems.push(`battle.${id}: step ${step.id} points past the board`);
  }
  return problems;
}

// Plays through it once with every faction, without the battles
function checkLadder(ladder, pack) {
  const roomFor = (id, features) => ({
    ...{ id, columns: MAX_BOARD, rows: 10, ground: pack.boards?.[0]?.ground },
    features,
  });
  const at = `ladder.${ladder.id}`;
  const problems = [];
  const { victory, defeat, deeds = {} } = ladder.experience;
  for (const [name, value] of Object.entries({ victory, defeat, ...deeds })) {
    if (!Number.isSafeInteger(value) || value < 0) problems.push(`${at}: experience.${name} ${value}`);
  }
  if (!(Number.isSafeInteger(ladder.limit) && ladder.limit > 0))
    problems.push(`${at}: limit ${ladder.limit}`);
  const { refund = 0 } = ladder;
  // Everything back would make every choice free
  if (!(Number.isSafeInteger(refund) && refund >= 0 && refund < 100))
    problems.push(`${at}: refund ${refund} %`);
  const { start, consolation, challenges, steps, levels, division } = ladder;
  const rewards = Object.fromEntries(steps.map(({ reward }, index) => [`battle ${index + 1}`, reward]));
  for (const [index, { reward }] of (division?.steps ?? []).entries())
    rewards[`division battle ${index + 1}`] = reward;
  for (const [index, { id, goal }] of (ladder.badges ?? []).entries()) {
    if (ladder.badges.findIndex((other) => other.id === id) !== index)
      problems.push(`${at}: badge ${id} twice`);
    for (const [name, value] of Object.entries(goal))
      if (name !== "of" && !(Number.isSafeInteger(value) && value >= (name === "division" ? 0 : 1)))
        problems.push(`${at}: badge ${id}: ${name} ${value}`);
    const cannot = {
      leader: !ladder.bosses,
      tier: !(ladder.merges ?? []).some(({ role }) =>
        Object.values(ladder.armies).some(
          (army) => (pack.units.find(({ id }) => id === army[role])?.tier ?? 0) >= goal.count,
        ),
      ),
      finish: goal.division > 0 && !division,
      circle: ![...steps, ...(division?.steps ?? [])].some(
        ({ map }) => pack.boards?.find((board) => board.id === map)?.circle,
      ),
    };
    if (cannot[goal.of]) problems.push(`${at}: nobody can get badge ${id}`);
  }
  if (ladder.ways) {
    const { from, maps } = ladder.ways;
    if (!(Number.isSafeInteger(from) && from >= 1)) problems.push(`${at}: ways.from ${from}`);
    if (new Set(maps).size < 2) problems.push(`${at}: ways to fewer than two places`);
    for (const map of maps)
      if (![...pack.maps, ...(pack.boards ?? [])].some(({ id }) => id === map))
        problems.push(`${at}: a way to unknown map "${map}"`);
  }
  const { riddles = [] } = ladder;
  if (riddles.length % 7 > 0) problems.push(`${at}: riddles are not whole weeks`);
  if (new Set(riddles).size < riddles.length) problems.push(`${at}: the same riddle on two days`);
  for (const [day, code] of riddles.entries())
    if (!readPuzzle(pack, ladder, `${code}.`)) problems.push(`${at}: riddle ${day} cannot be read`);
  if (ladder.custom) {
    const { id, budget, squads } = ladder.custom;
    rewards[`free.${id}`] = budget;
    if (!ladder.free) problems.push(`${at}: free.${id} without free battles`);
    for (const [faction, army] of Object.entries(ladder.armies)) {
      const free = army.filter(
        (unit) => !pack.units.some((one) => one.id === unit && Object.keys(one.cost ?? {}).length > 0),
      );
      if (free.length > 0) problems.push(`${at}: free.${id}: ${free.join(", ")} would cost nothing`);
      else if (squads.length === 0 || !fits(pack, ladder, faction, squads))
        problems.push(`${at}: free.${id}: ${faction} cannot begin with these squads`);
    }
  }
  if (ladder.onslaught) {
    const { waves, every, rest, first, more, boss, places, boons = 0 } = ladder.onslaught;
    if (boons > (pack.boons ?? []).length) problems.push(`${at}: onslaught: ${boons} boons on offer`);
    rewards["onslaught.first"] = first;
    rewards["onslaught.more"] = more;
    if (!ladder.custom || !ladder.bosses) problems.push(`${at}: onslaught without custom or bosses`);
    if (![waves, every, rest, boss].every((one) => Number.isSafeInteger(one) && one >= 1))
      problems.push(`${at}: onslaught: waves ${waves}, every ${every}, rest ${rest}, boss ${boss}`);
    if (places.length === 0) problems.push(`${at}: onslaught: no place`);
    for (const map of places)
      if (![...pack.maps, ...(pack.boards ?? [])].some(({ id }) => id === map))
        problems.push(`${at}: onslaught in unknown map "${map}"`);
    for (const faction of Object.keys(ladder.armies))
      if (!fits(pack, ladder, faction, [{ role: 0, rank: 1 }], first))
        problems.push(`${at}: onslaught: nobody of ${faction} comes for the first wave`);
  }
  for (const law of ladder.laws ?? []) {
    const { id, features, ...rules } = law;
    const { shield, orders, wounds, silence, closing, strikes, wind, mist, reserves, rhythm, captains } =
      rules;
    const weather = [
      ...checkStrikes(strikes, pack),
      ...checkWind(wind),
      ...checkMist(mist),
      ...checkReserves(reserves),
      ...checkRhythm({ rhythm, ground: "", features: features ?? [] }, pack),
      ...checkCaptains(captains),
    ];
    problems.push(...weather.map((problem) => `${at}: law ${id}: ${problem}`));
    if (!Object.values(rules).some(Boolean) && !features?.length)
      problems.push(`${at}: law ${id} changes nothing`);
    if (shield !== undefined && !(Number.isSafeInteger(shield) && shield > 0))
      problems.push(`${at}: law ${id}: shield ${shield}`);
    if (wounds !== undefined && !(Number.isSafeInteger(wounds) && wounds > 0 && wounds < 100))
      problems.push(`${at}: law ${id}: wounds ${wounds}`);
    if (silence !== undefined && !(Number.isSafeInteger(silence) && silence > 0))
      problems.push(`${at}: law ${id}: silence ${silence}`);
    if (orders !== undefined && !(Number.isSafeInteger(orders) && orders > 0 && ladder.orders))
      problems.push(`${at}: law ${id}: orders ${orders}`);
    if (closing && !(closing.from >= 1 && pack.terrain.find((one) => one.id === closing.to)?.harm))
      problems.push(`${at}: law ${id}: closing`);
    // As on a board of its own that has room for all of it
    if (features?.length) {
      problems.push(...checkBoard(roomFor(`law ${id}`, features), pack));
    }
  }
  for (const name of ["twists", "doctrines"]) {
    const rule = ladder[name];
    if (rule && !(rule.from >= 1 && rule.chance >= 1 && rule.chance <= 100))
      problems.push(`${at}: ${name} never come`);
  }
  if (ladder.twists && !ladder.laws?.length) problems.push(`${at}: twists without laws`);
  for (const { id, roles, features, trade } of ladder.doctrines?.kinds ?? []) {
    if (trade !== undefined && trade !== "numbers" && trade !== "ranks")
      problems.push(`${at}: doctrine ${id}: trade ${trade}`);
    if (features?.length) problems.push(...checkBoard(roomFor(`doctrine ${id}`, features), pack));
    if (roles.length < 2) problems.push(`${at}: doctrine ${id} has fewer than two roles`);
    for (const [faction, army] of Object.entries(ladder.armies))
      if (roles.some((role) => !army[role])) problems.push(`${at}: doctrine ${id}: ${faction} lacks a role`);
  }
  if (ladder.orders) {
    if (!(ladder.orders.choice >= ladder.orders.from))
      problems.push(`${at}: orders to choose from battle ${ladder.orders.choice}`);
    if (!(ladder.orders.from >= 1)) problems.push(`${at}: orders from battle ${ladder.orders.from}`);
    for (const id of Object.keys(ladder.armies))
      if (!pack.factions.find((one) => one.id === id)?.orders?.length)
        problems.push(`${at}: ${id} has no order`);
  }
  if (ladder.treasure) {
    const { from, chance, features } = ladder.treasure;
    if (!(from >= 1 && chance >= 1 && chance <= 100)) problems.push(`${at}: treasure never comes`);
    if (!features.some(({ obstacle }) => pack.obstacles?.find(({ id }) => id === obstacle)?.loot))
      problems.push(`${at}: treasure without a chest`);
    problems.push(...checkBoard(roomFor("treasure", features), pack));
  }
  if (ladder.wagers) {
    const { from, offers, stake, goals } = ladder.wagers;
    rewards["wagers.stake"] = stake;
    if (!(from >= 1 && offers >= 1 && goals.length >= offers)) problems.push(`${at}: wagers offer nothing`);
    for (const [index, { id, goal, prize }] of goals.entries()) {
      rewards[`wager ${id}`] = prize;
      if (goals.findIndex((other) => other.id === id) !== index) problems.push(`${at}: wager ${id} twice`);
      if (goal.of === "outnumbered" || goal.of === "finish")
        problems.push(`${at}: wager ${id}: nobody offers it`);
      if (!Object.entries(stake).every(([resource, amount]) => prize[resource] > amount))
        problems.push(`${at}: wager ${id} brings no more than its stake`);
    }
  }
  if (levels) {
    for (const name of ["experience", "more", "shield", "most"])
      if (!(Number.isSafeInteger(levels[name]) && levels[name] > 0))
        problems.push(`${at}: levels.${name} ${levels[name]}`);
  }
  if (ladder.balance) {
    if (!levels) problems.push(`${at}: balance needs levels, or the enemies could not train`);
    if (!pack.growths?.length) problems.push(`${at}: balance needs growths`);
    for (const name of ["from", "percent", "victory", "defeat", "highest", "most", "each", "times"])
      if (!(Number.isSafeInteger(ladder.balance[name]) && ladder.balance[name] > 0))
        problems.push(`${at}: balance.${name} ${ladder.balance[name]}`);
    const { least, percent } = ladder.balance;
    if (!(Number.isSafeInteger(least) && least <= 0 && percent + least > 0))
      problems.push(`${at}: balance.least ${least}`);
  }
  if (division) {
    if (!levels) problems.push(`${at}: a division needs levels, or nobody could keep up`);
    if (division.steps.length === 0) problems.push(`${at}: a division without battles`);
    for (const name of ["level", "raised"])
      if (!(Number.isSafeInteger(division[name]) && division[name] >= 0))
        problems.push(`${at}: division.${name} ${division[name]}`);
  }
  for (const [name, amounts] of Object.entries({ start, consolation, ...rewards }))
    problems.push(...checkAmounts(`${at}: ${name}`, amounts, pack.resources));
  if (challenges.length === 0) problems.push(`${at}: no challenge`);
  for (const { id, raised, reward } of challenges) {
    if (!(Number.isSafeInteger(raised) && raised >= 0 && raised <= 100))
      problems.push(`${at}: challenge ${id} raises ${raised} %`);
    if (!(Number.isSafeInteger(reward) && reward > 0))
      problems.push(`${at}: challenge ${id} brings ${reward} %`);
  }
  // Everybody has to find room wherever a battle can be drawn to
  for (const [series, name] of [
    [steps, "battle"],
    [division?.steps ?? [], "battle of a division"],
  ]) {
    for (const [index, { map, others }] of series.entries()) {
      if (!others) continue;
      if (others.length === 0 || new Set([map, ...others]).size <= others.length)
        problems.push(`${at}: ${name} ${index + 1}: a place is there twice, or no other one`);
      for (const other of others) {
        const there = { ...ladder, steps: [{ ...series[index], map: other, others: undefined }] };
        const [faction] = Object.keys(ladder.armies);
        try {
          const state = startLadder(there, { faction, difficulty: "normal", seed: 0 });
          const unit = ladder.armies[faction][0];
          const squads = Array.from({ length: ladder.limit }, (_, at) => ({
            id: `a${at + 1}`,
            unit,
            experience: 0,
          }));
          ladderBattle(
            pack,
            { ...there, ways: undefined, unlocks: undefined, gear: undefined },
            { ...state, squads },
          );
        } catch (error) {
          problems.push(`${at}: ${name} ${index + 1} at "${other}": ${error.message}`);
        }
      }
    }
  }
  const { closing } = ladder;
  if (closing) {
    const to = pack.terrain.find(({ id }) => id === closing.to);
    // In the first round nobody would have been warned
    if (!(Number.isSafeInteger(closing.from) && closing.from > 1))
      problems.push(`${at}: closing from round ${closing.from}`);
    const { rage = 1 } = closing;
    if (!(Number.isSafeInteger(rage) && rage >= 1)) problems.push(`${at}: closing with rage ${rage}`);
    if (!to?.harm || to.moveCost === null) problems.push(`${at}: closing into "${closing.to}" without harm`);
  }
  const led = [...steps, ...(division?.steps ?? [])].some(({ boss }) => boss);
  for (const faction of led ? Object.keys(ladder.armies) : []) {
    const boss = ladder.bosses?.[faction];
    if (!pack.units.some(({ id }) => id === boss)) problems.push(`${at}, ${faction}: nobody leads it`);
    else if (ladder.armies[faction].includes(boss)) problems.push(`${at}: "${boss}" can be recruited`);
  }
  for (const { role, wins, from } of ladder.unlocks ?? []) {
    if (ladder.steps.some(({ joins }) => joins.includes(role)))
      problems.push(`${at}: role ${role} can be recruited before it is unlocked`);
    if (!(Number.isSafeInteger(wins) && wins > 0))
      problems.push(`${at}: role ${role} needs ${wins} victories`);
    if (!(from >= 1 && from <= ladder.steps.length))
      problems.push(`${at}: role ${role} joins from battle ${from}, which does not exist`);
    for (const [faction, army] of Object.entries(ladder.armies))
      if (!army[role]) problems.push(`${at}, ${faction}: nobody has role ${role}`);
  }
  for (const { item, from } of ladder.gear ?? []) {
    if (!pack.items?.some(({ id }) => id === item)) problems.push(`${at}: unknown item "${item}"`);
    if (!(from >= 1 && from <= ladder.steps.length))
      problems.push(`${at}: item ${item} is for sale from battle ${from}, which does not exist`);
  }
  problems.push(...checkMerges(ladder, pack).map((problem) => `${at}: merge: ${problem}`));
  for (const [index, group] of (division?.merged ?? []).entries())
    for (const role of group.flat())
      for (const [faction, army] of Object.entries(ladder.armies))
        if (!army[role]) problems.push(`${at}, ${faction}: nobody has role ${role} of division ${index + 1}`);
  for (const { id, of, count } of ladder.titles ?? [])
    if (
      !["chasm", "ground", "warded", "leaders", "blast", "blow"].includes(of) ||
      !(Number.isSafeInteger(count) && count >= 1)
    )
      problems.push(`${at}: title "${id}" for ${count} ${of}`);
  if (ladder.heirlooms) {
    const { from, offers, most } = ladder.heirlooms;
    if (
      !from.every(
        (one, index) =>
          Number.isSafeInteger(one) && one > (from[index - 1] ?? 0) && one <= ladder.steps.length,
      )
    )
      problems.push(`${at}: heirlooms before battles ${from.join(", ")}`);
    if (
      !(Number.isSafeInteger(offers) && offers >= 1) ||
      !(Number.isSafeInteger(most) && most >= from.length)
    )
      problems.push(`${at}: ${offers} heirlooms to choose from, ${most} at most`);
    // Otherwise the last choice would be none
    if ((pack.heirlooms ?? []).length < most + offers - 1)
      problems.push(`${at}: too few heirlooms in the story`);
  }
  if (ladder.perks) {
    const { level, most } = ladder.perks;
    if (!(level >= 1 && level <= (ladder.levels?.most ?? 0)))
      problems.push(`${at}: perks from level ${level}`);
    if (!(Number.isSafeInteger(most) && most >= 1)) problems.push(`${at}: ${most} perks at most`);
    if (!pack.perks?.length) problems.push(`${at}: the story has no perks`);
  }
  problems.push(...checkTalents(ladder, pack).map((problem) => `${at}: ${problem}`));
  for (const faction of Object.keys(ladder.armies)) {
    if (!pack.factions.some(({ id }) => id === faction)) {
      problems.push(`${at}: unknown faction "${faction}"`);
      continue;
    }
    if (ladder.names) {
      const names = ladder.names[faction] ?? [];
      if (names.length < ladder.limit) problems.push(`${at}, ${faction}: fewer names than squads`);
      if (new Set(names).size < names.length) problems.push(`${at}, ${faction}: a name is there twice`);
    }
    try {
      let state = startLadder(ladder, { faction, difficulty: "normal", seed: 0 });
      const first = recruitsOf(ladder, state, 0).find((unit) => canPay(state.purse, costOf(pack, unit)));
      if (!first) throw new Error("nobody can join before battle 1");
      state = recruit(pack, ladder, state, first, 0);
      // The first two divisions: in the second one enemies are raised for the first time
      const divisions = division ? [0, 1, 2] : [0];
      const all = divisions.flatMap((number) =>
        stepsOf(ladder, { division: number }).map((_, won) => ({ division: number, won })),
      );
      for (const [index, place] of all.entries()) {
        state = { ...state, ...place };
        for (const { id } of challengesOf(pack, ladder, state)) {
          const next = challenge(pack, ladder, state, id);
          if (foesOf(pack, ladder, next).length === 0) throw new Error(`battle ${index + 1} has no enemies`);
          ladderBattle(pack, ladder, next);
        }
      }
      for (const { id } of ladder.free ?? []) {
        for (const place of freePlaces(ladder)) {
          const own = { ...readFreeChoice(pack, ladder, { own: faction }), size: id, place };
          if (freeBattle(pack, ladder, own, 0).battle.squads.length < 2)
            throw new Error(`free.${id} is empty`);
        }
      }
    } catch (error) {
      problems.push(`${at}, ${faction}: ${error.message}`);
    }
  }
  return problems;
}

function checkMerges(ladder, pack) {
  const { merges = [], armies, steps } = ladder;
  const recruited = recruitRoles(ladder);
  const reached = new Set(recruited);
  return merges.flatMap((merge) => {
    const { role, to, of, from, with: one = of, battle = 1, cost } = merge;
    const problems = checkAmounts("cost", cost, pack.resources);
    if (!(Number.isSafeInteger(from) && from >= 1)) problems.push(`from rank ${from}`);
    if (!(battle >= 1 && battle <= steps.length))
      problems.push(`from battle ${battle}, which does not exist`);
    if (new Set(of).size < 2) problems.push(`role ${role} needs two different ones`);
    if (of.includes(role)) problems.push(`role ${role} merges into itself`);
    if (!one.some((id) => of.includes(id))) problems.push(`nobody can become role ${role}`);
    // In the order of the pack: what comes later may need what came before
    for (const id of of)
      if (!reached.has(id)) problems.push(`role ${role} needs role ${id}, which nobody can have`);
    reached.add(role);
    for (const faction of Object.keys(armies))
      if (formsOf(pack, ladder, faction, merge).length === 0)
        problems.push(`${faction} has no role ${role} of rank ${to}`);
    return problems;
  });
}

// Whoever has a choice must be able to tell the answers apart
function checkTalents({ armies }, { units }) {
  const problems = [];
  const open = new Set(Object.values(armies).flat());
  for (const id of open) {
    const forms = units.find((unit) => unit.id === id)?.evolves?.to ?? [];
    const talents = forms.map((form) => units.find((unit) => unit.id === form)?.talent);
    if (forms.length > 1 && (talents.includes(undefined) || new Set(talents).size < forms.length))
      problems.push(`${id} can become ${forms.join(" or ")}, but their talents do not differ`);
    for (const form of forms) open.add(form);
  }
  return problems;
}

function checkWorld(world, pack) {
  const at = `world.${world.id}`;
  const problems = [
    ...checkMap(world, new Set(pack.terrain.map(({ id }) => id)), new Set(), at),
    ...checkAmounts(`${at}: purse`, world.purse, pack.resources),
  ];
  if (problems.length > 0) return problems;
  const factions = world.starts.map(({ faction }) => faction);
  for (const [index, faction] of factions.entries()) {
    if (!pack.factions.some(({ id }) => id === faction)) problems.push(`${at}: unknown faction "${faction}"`);
    if (factions.indexOf(faction) !== index) problems.push(`${at}: "${faction}" starts twice`);
  }
  for (const { faction, hero, slots, buildings } of world.starts) {
    if (!(slots >= buildings.length)) problems.push(`${at}: more buildings than slots for "${faction}"`);
    for (const id of buildings) {
      if (!pack.buildings.some((building) => building.id === id && building.faction === faction))
        problems.push(`${at}: "${faction}" cannot have the building "${id}"`);
    }
    const def = pack.heroes.find(({ id }) => id === hero);
    if (def && def.faction !== faction) problems.push(`${at}: "${hero}" does not belong to "${faction}"`);
  }
  problems.push(...checkGuards(world, pack), ...checkCities(world, pack));
  problems.push(...checkPlaces(world, pack));
  try {
    const difficulty = { battle: "normal", world: "normal" };
    const controllers = Object.fromEntries(factions.map((faction) => [faction, "ai"]));
    const game = worldGame(pack, world.id, { controllers, difficulty, seed: 0 }).world;
    // Every fight that can happen needs a map with room for both
    const spawned = pack.modules
      .flatMap(({ faction, armies = [] }) => armies.map((army) => ({ faction, army })))
      .map(({ faction, army }, index) => ({
        ...{ id: `army ${index + 1}`, faction, hex: game.cities[0].hex, reward: {} },
        squads: army.map((unit, at) => ({ id: `${unit} ${at}`, unit, health: 1, experience: 0 })),
      }));
    // Two heroes can meet wherever they can walk, each with a full army and citizens beside them
    const grounds = new Map([...readMap(world).values()].map((field) => [field.terrain, field.hex]));
    for (const [terrain, hex] of grounds) {
      if (pack.terrain.find(({ id }) => id === terrain)?.moveCost === null) continue;
      const squads = Array.from({ length: DEFENDERS }, (_, at) => ({
        ...{ id: `crowd ${at}`, health: 1, experience: 0 },
        unit: pack.units[at % pack.units.length].id,
      }));
      spawned.push({ id: `crowd on ${terrain}`, faction: "", hex, reward: {}, squads });
    }
    for (const hero of game.heroes) {
      for (const guard of [...game.guards, ...spawned]) {
        const clash = { hero: hero.id, hex: guard.hex, militia: [] };
        clashBattle(pack, { ...game, heroes: [hero], guards: [guard], clash });
      }
    }
  } catch (error) {
    problems.push(`${at}: ${error.message}`);
  }
  return problems;
}

// The checks of a world, for some maps that come out of it
const RECIPE_SEEDS = 3;

function checkRecipe(recipe, pack) {
  const at = `world.${recipe.id}`;
  const problems = [];
  if (recipe.layouts.length === 0) problems.push(`${at}: no layouts`);
  for (const spots of recipe.layouts) {
    if (spots.length < recipe.starts.length) problems.push(`${at}: a layout has too few spots`);
  }
  if (problems.length > 0) return problems;
  for (let seed = 0; seed < RECIPE_SEEDS; seed++) {
    try {
      const world = drawWorld(pack, recipe, seed);
      const alone = { ...pack, recipes: [], worlds: [world] };
      problems.push(...checkWorld(world, alone), ...checkModules(alone));
    } catch (error) {
      problems.push(`${at}: ${error.message}`);
    }
    if (problems.length > 0) break;
  }
  return problems;
}

function checkPlaces({ id, legend, rows, starts, outposts, finds }, pack) {
  const problems = [];
  const taken = new Set([...starts, ...outposts].map(({ column, row }) => `${column}, ${row}`));
  for (const { find, column, row } of finds) {
    const place = `${column}, ${row}`;
    const at = `world.${id}: ${find} on ${place}`;
    if (!pack.finds.some((entry) => entry.id === find)) problems.push(`${at}: unknown find`);
    if (taken.has(place)) problems.push(`${at}: something else is there`);
    taken.add(place);
    const terrain = legend[rows[row]?.split(" ")[column]?.[0]];
    if ((pack.terrain.find((entry) => entry.id === terrain)?.moveCost ?? null) === null)
      problems.push(`${at}: nobody can get there`);
  }
  return problems;
}

function checkGuards({ id, legend, rows, starts, guards }, pack) {
  const problems = [];
  const taken = new Set(starts.map(({ column, row }) => `${column}, ${row}`));
  for (const { faction, column, row, squads, reward, match = 0 } of guards) {
    const place = `${column}, ${row}`;
    const at = `world.${id}: guards on ${place}`;
    problems.push(...checkAmounts(`${at}: reward`, reward, pack.resources));
    if (!pack.factions.some((entry) => entry.id === faction && entry.neutral))
      problems.push(`${at}: "${faction}" is not a neutral faction`);
    if (squads.length === 0) problems.push(`${at}: no squads`);
    if (!Number.isInteger(match) || match < 0 || match > 200)
      problems.push(`${at}: match ${match} is not 0 to 200`);
    if (taken.has(place)) problems.push(`${at}: someone else stands there`);
    taken.add(place);
    const terrain = legend[rows[row]?.split(" ")[column]?.[0]];
    if ((pack.terrain.find((entry) => entry.id === terrain)?.moveCost ?? null) === null)
      problems.push(`${at}: nobody can get there`);
  }
  return problems;
}

function checkCities({ id, legend, rows, starts, outposts, finds, cities }, pack) {
  const problems = [];
  const taken = new Set([...starts, ...outposts, ...finds].map(({ column, row }) => `${column}, ${row}`));
  for (const { faction, column, row, slots } of cities) {
    const place = `${column}, ${row}`;
    const at = `world.${id}: free city on ${place}`;
    if (!pack.factions.some((entry) => entry.id === faction && entry.neutral))
      problems.push(`${at}: "${faction}" is not a neutral faction`);
    if (!(slots >= 1)) problems.push(`${at}: no slots`);
    if (taken.has(place)) problems.push(`${at}: something else is there`);
    taken.add(place);
    const terrain = legend[rows[row]?.split(" ")[column]?.[0]];
    if ((pack.terrain.find((entry) => entry.id === terrain)?.moveCost ?? null) === null)
      problems.push(`${at}: nobody can get there`);
  }
  return problems;
}

function checkTexts(pack) {
  const problems = [];
  const lessons = pack.battles
    .filter(({ practice, puzzle }) => practice || puzzle)
    .map(({ id }) => `battle.${id}.lesson`);
  const steps = pack.battles.flatMap(({ id, guide = [] }) =>
    guide.map((step) => `battle.${id}.step.${step.id}`),
  );
  // For the choice before a game
  const maps = [...pack.worlds, ...pack.recipes];
  const sides = new Set(maps.flatMap(({ starts }) => starts.map(({ faction }) => faction)));
  for (const { armies } of pack.ladders ?? []) for (const faction of Object.keys(armies)) sides.add(faction);
  const intros = [...sides].map((id) => `faction.${id}.intro`);
  const required = [
    "story.name",
    "story.intro",
    ...contentKeys(pack),
    ...moduleKeys(pack),
    ...findKeys(pack),
    ...lessons,
    ...campaignKeys(pack),
    ...townKeys(pack),
    ...steps,
    ...intros,
    ...contentIds(pack).law.map((id) => `law.${id}.info`),
    ...(pack.perks?.length ? ["perks.from"] : []),
    ...contentIds(pack).doctrine.map((id) => `doctrine.${id}.info`),
    ...contentIds(pack).heirloom.map((id) => `heirloom.${id}.info`),
  ];
  // Own names for the levels: all four or none, a mixture has no order anyone could see
  const levels = DIFFICULTIES.map((id) => `difficulty.${id}`);
  if (Object.values(pack.texts).some((table) => levels.some((key) => key in table))) required.push(...levels);
  for (const [language, table] of Object.entries(pack.texts)) {
    for (const key of required) {
      if (!table[key]?.trim()) problems.push(`texts/${language}: "${key}" is missing`);
    }
    for (const key of Object.keys(table)) {
      if (!required.includes(key)) problems.push(`texts/${language}: "${key}" belongs to nothing`);
    }
  }
  for (const language of ["en", "de"]) {
    if (!pack.texts[language]) problems.push(`texts/${language} is missing`);
  }
  return problems;
}

// GroundTexture in src/story/types.ts
const TEXTURES = ["ripples", "waves", "cracks", "plates", "branches", "stones", "reeds", "barbs"];

function checkTheme(pack) {
  const { colours, terrain, factions } = pack.look.theme;
  const ids = contentIds(pack);
  const problems = [
    ...sameKeys("theme.terrain", Object.keys(terrain), ids.terrain),
    ...sameKeys("theme.factions", Object.keys(factions), ids.faction),
  ];
  const groups = { colours };
  for (const [id, look] of Object.entries(terrain)) {
    // What only three dimensions show is a matter of types, besides its colours
    const { texture, shiny: _, surface: __, grows: ___, bloom = [], ...value } = look;
    groups[`terrain.${id}`] = { ...value, ...bloom };
    if (texture !== undefined && !TEXTURES.includes(texture)) {
      problems.push(`theme.terrain.${id}: unknown texture "${texture}"`);
    }
  }
  for (const [id, { like, crest, ...value }] of Object.entries(factions)) {
    groups[`factions.${id}`] = value;
    if (crest !== undefined && !/^M[\d\sa-z.,-]+$/i.test(crest))
      problems.push(`theme.factions.${id}: the crest is no path`);
    if (like !== undefined && !factions[like]?.away)
      problems.push(`theme.factions.${id}: is like "${like}", which has no other colours`);
  }
  let readable = true;
  for (const [group, values] of Object.entries(groups)) {
    for (const [name, colour] of Object.entries(values)) {
      if (COLOUR.test(colour)) continue;
      readable = false;
      problems.push(`theme.${group}.${name}: "${colour}" is not #rrggbb in lower case`);
    }
  }
  if (!readable) return problems;
  const compare = (front, back, one, other, needed) => {
    const ratio = contrast(one, other);
    if (ratio < needed) {
      problems.push(`theme: ${front} on ${back} has contrast ${ratio.toFixed(1)}, needed: ${needed}`);
    }
  };
  for (const back of ["background", "surface"]) {
    for (const front of ["text", "muted", "accent"]) {
      compare(front, back, colours[front], colours[back], MIN_CONTRAST);
    }
    for (const [id, { colour, away = colour }] of Object.entries(factions)) {
      compare(`factions.${id}`, back, colour, colours[back], MIN_CONTRAST_SHAPE);
      compare(`factions.${id}.away`, back, away, colours[back], MIN_CONTRAST_SHAPE);
    }
  }
  return problems;
}

function checkAssets(pack, dir) {
  const problems = [];
  const look = join(dir, "look");
  const keys = contentKeys(pack);
  const used = new Set();
  let bytes = 0;
  for (const [key, file] of Object.entries(pack.look.assets)) {
    if (!keys.includes(key)) problems.push(`assets: "${key}" belongs to nothing`);
    if (isAbsolute(file) || normalize(file).startsWith("..")) {
      problems.push(`assets: ${file} is outside look/`);
      continue;
    }
    if (used.has(normalize(file))) continue;
    used.add(normalize(file));
    if (!existsSync(join(look, file))) {
      problems.push(`assets: look/${file} is missing`);
      continue;
    }
    if (!ASSET_TYPES.includes(extname(file)))
      problems.push(`assets: ${file} is not ${ASSET_TYPES.join(", ")}`);
    const size = statSync(join(look, file)).size;
    bytes += size;
    if (extname(file) === ".svg")
      problems.push(...checkSvg(file, size, readFileSync(join(look, file), "utf8")));
  }
  if (bytes > MAX_STORY_BYTES) problems.push(`look/: ${bytes} bytes, allowed: ${MAX_STORY_BYTES}`);
  // Left-over images: nobody would notice that they are never shipped
  for (const entry of existsSync(look) ? readdirSync(look, { recursive: true, withFileTypes: true }) : []) {
    const file = join(entry.parentPath, entry.name).slice(look.length + 1);
    if (entry.isFile() && ASSET_TYPES.includes(extname(file)) && !used.has(file)) {
      problems.push(`look/${file} is not in assets`);
    }
  }
  return problems;
}

// Every part is drawn many times a second
function checkFigures(pack) {
  const problems = [];
  const keys = [
    ...pack.units.map(({ id }) => `unit.${id}`),
    ...pack.heroes.map(({ id }) => `hero.${id}`),
    ...pack.outposts.map(({ id }) => `outpost.${id}`),
    ...pack.finds.map(({ id }) => `find.${id}`),
    ...pack.worlds.flatMap(({ starts, cities }) =>
      [...starts, ...cities].map(({ faction }) => `city.${faction}`),
    ),
    ...pack.recipes.flatMap(({ starts, near, middle }) =>
      [...starts, ...[...near, ...middle].flatMap(({ city }) => city ?? [])].map(
        ({ faction }) => `city.${faction}`,
      ),
    ),
  ];
  for (const [key, { bones, parts, weapon = [], clips }] of Object.entries(pack.look.figures ?? {})) {
    const problem = (text) => problems.push(`figures.${key}: ${text}`);
    if (!keys.includes(key)) problem("belongs to nothing");
    if (parts.length > MAX_PARTS) problem(`${parts.length} parts, allowed: ${MAX_PARTS}`);
    for (const id of Object.keys(bones)) {
      const seen = new Set();
      for (let at = id; at !== undefined; at = bones[at]?.parent) {
        if (!bones[at]) problem(`bone "${id}" hangs on the unknown bone "${at}"`);
        if (seen.has(at)) problem(`bone "${id}" hangs on itself`);
        if (!bones[at] || seen.has(at)) break;
        seen.add(at);
      }
    }
    const tracks = Object.values(clips).flatMap((clip) => Object.entries(clip.tracks));
    const named = [...parts.flatMap(({ bone }) => bone ?? []), ...weapon, ...tracks.map(([bone]) => bone)];
    for (const bone of new Set(named)) if (!bones[bone]) problem(`unknown bone "${bone}"`);
    for (const { shape, paint, points } of parts) {
      if (paint !== "faction" && !COLOUR.test(paint)) problem(`"${paint}" is not a colour`);
      if (shape === "plate" && points.length < 3) problem("a plate needs 3 points");
    }
    for (const [bone, track] of tracks) {
      const times = track.map(({ time }) => time);
      const rising = times.every((time, index) => time >= 0 && time <= 1 && !(time <= times[index - 1]));
      if (!rising) problem(`the times for "${bone}" do not rise from 0 to 1`);
    }
  }
  return problems;
}

// With models everything that can stand on a board needs one: the view has nothing to show instead
function checkModels(pack, dir) {
  const { models } = pack.look;
  if (!models) return [];
  const file = join(dir, "look", models.kit);
  if (extname(file) !== ".bin" || !existsSync(file)) return [`models: look/${models.kit} is missing`];
  const bytes = readFileSync(file);
  const kit = readKit(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const problems = [
    ...sameKeys("models.figures", Object.keys(models.figures), [
      ...pack.units.map(({ id }) => `unit.${id}`),
      ...pack.heroes.map(({ id }) => `hero.${id}`),
    ]),
    ...sameKeys("models.obstacles", Object.keys(models.obstacles), contentIds(pack).obstacle),
    ...Object.keys(models.flying ?? {})
      .filter((id) => !contentIds(pack).obstacle.includes(id))
      .map((id) => `models.flying: unknown obstacle "${id}"`),
  ];
  const checkMoves = (at, moves) => {
    for (const [name, { clip, hit = 0.5 }] of Object.entries(moves)) {
      if (!kit.clips.has(clip)) problems.push(`${at}.${name}: unknown clip "${clip}"`);
      if (!(hit > 0 && hit < 1)) problems.push(`${at}.${name}: hit ${hit} is not between 0 and 1`);
    }
  };
  const checkPaint = (at, paint) => {
    for (const [from, to] of paint) {
      if (!COLOUR.test(from) || !(to === "faction" || COLOUR.test(to))) {
        problems.push(`${at}: "${from}" → "${to}" is not a pair of colours`);
      }
    }
  };
  checkMoves("models.moves", models.moves);
  for (const name of ["idle", "move", "strike", "hurt", "fall"]) {
    if (!models.moves[name]) problems.push(`models.moves: "${name}" is missing`);
  }
  for (const [key, { parts, paint = [], extra = [], joints = [], moves = {} }] of Object.entries(
    models.figures,
  )) {
    const at = `models.${key}`;
    for (const part of parts) if (!kit.parts.has(part)) problems.push(`${at}: unknown part "${part}"`);
    const bones = kit.bones.map(({ name }) => name);
    for (const { name, parent, like } of joints) {
      if (bones.includes(name)) problems.push(`${at}: the kit has a bone "${name}" already`);
      for (const bone of [parent, like])
        if (!bones.includes(bone)) problems.push(`${at}.${name}: unknown bone "${bone}"`);
    }
    const all = [...bones, ...joints.map(({ name }) => name)];
    for (const { bone } of extra) {
      if (!all.includes(bone)) problems.push(`${at}: unknown bone "${bone}"`);
    }
    checkPaint(at, paint);
    checkMoves(at, moves);
  }
  for (const [id, { thing, extra = [], paint = [] }] of Object.entries(models.obstacles)) {
    // Some are made of nothing but own additions
    if (thing === undefined ? extra.length === 0 : !kit.things.has(thing))
      problems.push(`models.obstacles.${id}: unknown thing "${thing}"`);
    checkPaint(`models.obstacles.${id}`, paint);
  }
  return [...problems, ...checkEffects(pack, kit), ...checkSkits(pack, kit), ...checkTown(pack, kit.things)];
}

// The scenes of the title screen and before a battle: whoever plays has to exist, and has to be gone or done in time
function checkSkits(pack, kit) {
  const { skits: look, preludes = [], figures, obstacles } = pack.look.models;
  const problems = [];
  const { terrain, map, faction } = contentIds(pack);
  if (look && !terrain.includes(look.ground)) problems.push(`skits: "${look.ground}" is no terrain`);
  if (look?.mood !== undefined && !map.includes(look.mood)) problems.push(`skits: "${look.mood}" is no map`);
  const scenes = [...(look?.skits ?? []), ...preludes];
  const ids = scenes.map(({ id }) => id);
  if (look?.skits.length === 0) problems.push("skits: there is none");
  if (new Set(ids).size < ids.length) problems.push("skits: an id is there twice");
  for (const { id, lasts, still, cast, cues } of scenes) {
    const at = `skits.${id}`;
    if (!(still > 0 && still < lasts)) problems.push(`${at}: still ${still} is not within the scene`);
    for (const [who, { unit, thing, faction: side }] of Object.entries(cast)) {
      if ((unit === undefined) === (thing === undefined))
        problems.push(`${at}.${who}: is either a unit or a thing`);
      if (unit !== undefined && !figures[`unit.${unit}`]) problems.push(`${at}.${who}: "${unit}" is no unit`);
      if (unit !== undefined && !faction.includes(side))
        problems.push(`${at}.${who}: "${side}" is no faction`);
      if (typeof thing === "string" && !obstacles[thing])
        problems.push(`${at}.${who}: "${thing}" is no obstacle`);
    }
    for (const { at: when, who, clip, says = "", puff } of cues) {
      const cue = `${at} at ${when}`;
      if (!cast[who]) problems.push(`${cue}: nobody is called "${who}"`);
      if (!(when >= 0 && when <= lasts)) problems.push(`${cue}: is not within the scene`);
      if (clip !== undefined && !kit.clips.has(clip)) problems.push(`${cue}: unknown clip "${clip}"`);
      // It has to work in every language
      if (/\p{L}{2}/u.test(says)) problems.push(`${cue}: "${says}" is a word, only signs are allowed`);
      if (typeof puff === "string" && puff !== "fly" && !SOUND_CUES.includes(puff))
        problems.push(`${cue}: unknown cue "${puff}"`);
    }
  }
  for (const { id, arrives, lasts } of preludes)
    if (!(arrives > 0 && arrives < lasts)) problems.push(`skits.${id}: the armies come outside of the scene`);
  return problems;
}

// Particles are drawn all in one, with an upper limit for a whole battle
function checkEffects(pack, kit) {
  const { effects, figures, moods = {}, metals = [] } = pack.look.models;
  const problems = [];
  for (const [key, { halos = [] }] of Object.entries(figures)) {
    for (const { bone, colour } of halos) {
      if (!kit.bones.some(({ name }) => name === bone))
        problems.push(`models.${key}: unknown bone "${bone}"`);
      if (!COLOUR.test(colour)) problems.push(`models.${key}: "${colour}" is not a colour`);
    }
  }
  const checkPuffs = (at, puffs, widest = 4) => {
    const many = puffs.reduce((sum, puff) => sum + puff.many, 0);
    if (many > MAX_PUFFS) problems.push(`${at}: ${many} particles, allowed: ${MAX_PUFFS}`);
    for (const { many, colours, size, lasts } of puffs) {
      if (!(many >= 1 && lasts > 0)) problems.push(`${at}: many and lasts are above 0`);
      if (colours.length === 0 || !colours.every((colour) => COLOUR.test(colour)))
        problems.push(`${at}: "${colours}" are not colours`);
      if (!size.every((side) => side >= 0 && side <= widest))
        problems.push(`${at}: sizes go from 0 to ${widest}`);
    }
  };
  for (const colour of metals) if (!COLOUR.test(colour)) problems.push(`metals: "${colour}" is not a colour`);
  for (const [id, { background, haze, rock = haze, sun, sky, air = [] }] of Object.entries(moods)) {
    if (!contentIds(pack).map.includes(id)) problems.push(`moods: "${id}" is no map`);
    for (const colour of [background, haze, rock, sun.colour, sky.above, sky.side, sky.below])
      if (!COLOUR.test(colour)) problems.push(`moods.${id}: "${colour}" is not a colour`);
    if (!(sun.from[1] > 0)) problems.push(`moods.${id}: the sun is below the ground`);
    checkPuffs(`moods.${id}`, air, 12);
  }
  if (!effects) return problems;
  const {
    cues,
    units = {},
    shots = {},
    poisoned = [],
    shielded = [],
    warded = [],
    stunned = [],
    roused = [],
    chased = [],
    obstacles = {},
    grounds = {},
    steaming = [],
  } = effects;
  const known = [...pack.units, ...pack.heroes].map(({ id }) => id);
  // What bursts by itself may look different, too
  const bursting = burstingIn(pack);
  const punching = (pack.obstacles ?? [])
    .filter(({ punches, pelts, loops }) => punches || pelts || loops)
    .map(({ id }) => id);
  for (const id of [...Object.keys(units), ...Object.keys(shots)]) {
    if (!known.includes(id) && !(units[id] && bursting.includes(id)) && !(shots[id] && punching.includes(id)))
      problems.push(`effects: "${id}" is no unit`);
  }
  for (const id of Object.keys(obstacles)) {
    if (!contentIds(pack).obstacle.includes(id)) problems.push(`effects.obstacles: "${id}" is no obstacle`);
  }
  for (const [id, { colour, size }] of Object.entries(shots)) {
    if (!COLOUR.test(colour)) problems.push(`effects.shots.${id}: "${colour}" is not a colour`);
    if (!size.every((side) => side > 0)) problems.push(`effects.shots.${id}: a size is above 0`);
  }
  for (const [group, defs] of Object.entries({ cues, ...units })) {
    for (const [cue, puffs] of Object.entries(defs)) {
      if (cue !== "fly" && !SOUND_CUES.includes(cue)) problems.push(`effects.${group}: unknown cue "${cue}"`);
      checkPuffs(`effects.${group}.${cue}`, puffs);
    }
  }
  for (const id of Object.keys(grounds)) {
    if (!contentIds(pack).terrain.includes(id)) problems.push(`effects.grounds: "${id}" is no terrain`);
  }
  const always = { steaming, poisoned, shielded, warded, stunned, roused, chased, ...obstacles, ...grounds };
  for (const [group, puffs] of Object.entries(always)) checkPuffs(`effects.${group}`, puffs);
  return problems;
}

/** Things and ground that go off by themselves. */
const burstingIn = ({ obstacles = [], terrain }) =>
  [...obstacles.filter(({ blast }) => blast), ...terrain.filter(({ spouts }) => spouts?.blows)].map(
    ({ id }) => id,
  );

/** Things that are heard themselves when somebody uses them. */
const heardIn = ({ obstacles = [] }) =>
  obstacles
    .filter((one) =>
      [
        "sands",
        "swaps",
        "fuse",
        "pricks",
        "serves",
        "swells",
        "dozes",
        "hurls",
        "snaps",
        "punches",
        "spares",
        "pelts",
        "spills",
        "loops",
        "naps",
        "reels",
        "spices",
      ].some((use) => one[use]),
    )
    .map(({ id }) => id);

function checkSounds(pack, dir) {
  const { sounds = { cues: {} }, music = {} } = pack.look;
  const problems = [];
  const factions = pack.factions.map(({ id }) => id);
  for (const [id, { loud = 100 }] of Object.entries(music)) {
    if (!factions.includes(id)) problems.push(`music: "${id}" is no faction`);
    if (!(loud > 0 && loud <= 200)) problems.push(`music.${id}: loud ${loud} is not 1 to 200`);
  }
  const units = [...pack.units, ...pack.heroes].map(({ id }) => id);
  for (const id of Object.keys(sounds.units ?? {})) {
    if (![units, burstingIn(pack), heardIn(pack)].some((ids) => ids.includes(id)))
      problems.push(`sounds.units: "${id}" is no unit`);
  }
  const groups = { cues: sounds.cues, ...sounds.units };
  for (const [group, defs] of Object.entries(groups)) {
    for (const [cue, { files, loud = 100 }] of Object.entries(defs)) {
      if (!SOUND_CUES.includes(cue)) problems.push(`sounds.${group}: unknown cue "${cue}"`);
      if (files.length === 0) problems.push(`sounds.${group}.${cue}: no file`);
      if (!(loud > 0 && loud <= 200)) problems.push(`sounds.${group}.${cue}: loud ${loud} is not 1 to 200`);
    }
  }
  const look = join(dir, "look");
  const pieces = musicFiles(music);
  const used = [...soundFiles(sounds), ...pieces];
  for (const file of used) {
    const most = pieces.includes(file) ? MAX_MUSIC_BYTES : MAX_SOUND_BYTES;
    const path = join(look, file);
    if (extname(file) !== ".mp3") problems.push(`sounds: ${file} is not .mp3, which every browser can play`);
    else if (normalize(file).startsWith("..") || !existsSync(path))
      problems.push(`sounds: look/${file} is missing`);
    else if (statSync(path).size > most)
      problems.push(`look/${file}: ${statSync(path).size} bytes, allowed: ${most}`);
  }
  for (const entry of readdirSync(look, { recursive: true })) {
    if (extname(entry) === ".mp3" && !used.includes(entry.replaceAll("\\", "/")))
      problems.push(`look/${entry} is neither in sounds nor in music`);
  }
  return problems;
}

function checkSvg(file, size, source) {
  const problems = [];
  if (size > MAX_SVG_BYTES) problems.push(`look/${file}: ${size} bytes, allowed: ${MAX_SVG_BYTES}`);
  if (!/\sviewBox=/.test(source)) problems.push(`look/${file}: no viewBox`);
  const forbidden = source.match(/<(?:script|text|image|foreignObject)\b/);
  if (forbidden) problems.push(`look/${file}: ${forbidden[0]}> is not allowed`);
  return problems;
}

const contentKeys = (pack) =>
  Object.entries(contentIds(pack)).flatMap(([kind, ids]) => ids.map((id) => `${kind}.${id}`));

function sameKeys(where, actual, expected) {
  return [
    ...expected.filter((id) => !actual.includes(id)).map((id) => `${where}: "${id}" is missing`),
    ...actual.filter((id) => !expected.includes(id)).map((id) => `${where}: "${id}" belongs to nothing`),
  ];
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// WCAG 2 relative luminance
function luminance(colour) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const value = Number.parseInt(colour.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

// Names of a story in program code. Story and faction ids: anywhere outside comments, in any spelling. The other
// ids are everyday words ("parts", "water"), so they only count as a string or as a part of a key ("terrain.sand").
export function findStoryNames(source, packs) {
  const names = packs.flatMap((pack) => [pack.id, ...contentIds(pack).faction]);
  const others = new Set(packs.flatMap((pack) => Object.values(contentIds(pack)).flat()));
  const anywhere = names.map((name) => ({
    name,
    pattern: new RegExp(`(?<![a-z])${name.replaceAll(/[.-]/g, "[-_. ]?")}(?![a-z])`, "i"),
  }));
  const hits = [];
  // Replaces comments with spaces, so that the line numbers stay right
  const code = source.replace(
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
    (match, string) => string ?? match.replace(/[^\n]/g, " "),
  );
  code.split("\n").forEach((line, index) => {
    const found = new Set(anywhere.filter(({ pattern }) => pattern.test(line)).map(({ name }) => name));
    for (const [, , string] of line.matchAll(/(["'`])((?:\\.|(?!\1).)*)\1/g)) {
      if (others.has(string)) found.add(string);
      for (const part of string.split(/[.:/]/)) if (others.has(part)) found.add(part);
    }
    for (const name of found) hits.push({ line: index + 1, name });
  });
  return hits;
}
