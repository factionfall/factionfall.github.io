#!/usr/bin/env node
// effects – pictures of single moments of a battle in 3D, without playing one: one row for each scene, one column for
// each moment.
//
// Usage:   npm run effects -- [hit shot barrel …] [--story arena] [--by humans.archmage.3] [--on orcs.brawler]
//          [--times 0.2,0.36,0.5,0.75] [--terrain grass] [--place powder,yard] [--detail rich|plain] [--zoom 1.4] [--size 380x260] [--out tmp/effects.png]
// Scenes:  hit block shot blast barrel spill storm frost smoke hourglass fuse swap prick totem snowball dragon cannon snapjaw glove goat cake tub boomerang bed rod chilli oil lodestone boulder cart heal shield poison rout walk surrender rest fire trap crash engine boom spin flood bounce toss bees sink sinkpull sinkgone topple banner raise stun summon scare darken dark ignite chill broken (--by a boss). Missing: hit shot barrel heal shield poison
//          With --place: one row for each scene in the light and on the ground of each of these maps
// Output:  path of the picture
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { createServer } from "vite";
import { withPage } from "../lib/browser.mjs";
import { fail, helpFrom, repoRoot } from "../lib/cli.mjs";

helpFrom(import.meta.url);
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    story: { type: "string", default: "arena" },
    by: { type: "string" },
    on: { type: "string" },
    times: { type: "string", default: "0.2,0.36,0.5,0.75" },
    terrain: { type: "string" },
    place: { type: "string" },
    detail: { type: "string", default: "rich" },
    zoom: { type: "string", default: "1.4" },
    size: { type: "string", default: "380x260" },
    out: { type: "string", default: "tmp/effects.png" },
  },
});
const [width, height] = values.size.split("x").map(Number);
const times = values.times.split(",").map(Number);
if (!(width > 0 && height > 0) || !times.every((time) => time >= 0 && time <= 1))
  fail("--size is like 380x260, --times are from 0 to 1");
const scenes = positionals.length ? positionals : ["hit", "shot", "barrel", "heal", "shield", "poison"];
const places = values.place?.split(",") ?? [null];
const rows = scenes.flatMap((scene) => places.map((place) => ({ scene, place })));
const wish = { ...values, rows, times, width, height };

// Runs in the page
async function sheet({ story, by, on, rows, times, terrain, detail, zoom, width, height }) {
  const [
    { Board },
    { kindsOf },
    { raysOf },
    { readKit },
    { beatsOf },
    { frameOf },
    { startBattle },
    { distance, fromOffset, hexKey, neighbours },
  ] = await Promise.all(
    [
      "view3d/Board",
      "view3d/floor",
      "core/battle/light",
      "view3d/kit",
      "view/beats",
      "view/frame",
      "core/battle/state",
      "core/hex",
    ].map((name) => import(`/src/${name}.ts`)),
  );
  const index = await (await fetch("/stories/index.json")).json();
  const entry = index.find(({ id }) => id === story);
  if (!entry) throw new Error(`No story ${story}`);
  const folder = `/stories/${entry.path}/`;
  const pack = await (await fetch(`${folder}story.json`)).json();
  const { theme, models } = pack.look;
  if (!models) throw new Error(`${story} has no models`);
  const kit = readKit(await (await fetch(`${folder}look/${models.kit}`)).arrayBuffer());
  const [one, two] = pack.factions;
  const unitOf = (id) => {
    const unit = pack.units.find((other) => other.id === id);
    if (!unit) throw new Error(`No unit ${id}`);
    return unit;
  };
  const near = pack.units.filter(({ range }) => range === 1);
  const far = pack.units.filter(({ range }) => range > 2);
  const factionOf = (id) => pack.factions.find(({ id: faction }) => id.startsWith(`${faction}.`)) ?? one;

  /** Two against two on a small field. Not by the rules: the events are made up. */
  const sceneOf = (name, place) => {
    const shot = name === "shot" || name === "blast";
    const attacker = unitOf(by ?? (shot ? far : near)[0].id).id;
    const target = unitOf(on ?? near.find(({ id }) => factionOf(id) !== factionOf(attacker)).id).id;
    const track = [fromOffset(3, 2), fromOffset(4, 2), fromOffset(5, 2), fromOffset(5, 3)];
    const board = new Map();
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < 7; column++) {
        const hex = fromOffset(column, row);
        const map = pack.boards?.find(({ id }) => id === place);
        const usual = terrain ?? map?.ground ?? pack.terrain[0].id;
        const onTrack = name === "cart" && track.some((one) => hexKey(one) === hexKey(hex));
        const onSeesaw = name === "toss" && row === 2 && (column === 2 || column === 3);
        const seesaw = onSeesaw && pack.terrain.find(({ tosses }) => tosses).id;
        const over =
          name === "bridge" && column > 2 && column < 6 && (row === 2 ? "hangs" : row > 0 && "chasm");
        const snowy = name === "avalanche" && row === 1 && column > 1 && column < 5 && "slips";
        const wet = name === "raft" && column > 1 && column < 7 && row > 0;
        const raft = wet && pack.terrain.find(({ floats }) => floats?.to === 0);
        const afloat = wet && (column < 4 && row < 3 ? raft.id : raft.floats.over);
        const onGeyser = name === "geyser" && row === 2 && (column === 2 || column === 3);
        const geyser =
          onGeyser &&
          pack.terrain.find(({ spouts }) => spouts?.to === 0 && !spouts.blows === (column === 2)).id;
        const sandy =
          name.startsWith("sink") && column > 1 && column < 5 && pack.terrain.find(({ sinks }) => sinks).id;
        const special =
          sandy ||
          geyser ||
          afloat ||
          seesaw ||
          (snowy && pack.terrain.find((one) => one[snowy]).id) ||
          (over && pack.terrain.find((one) => one[over]).id);
        const ground = special || (onTrack ? pack.terrain.find(({ guides }) => guides).id : usual);
        board.set(hexKey(hex), { hex, terrain: ground, height: column === 6 ? 1 : 0 });
      }
    }
    // Close to the middle, where the picture is
    const [start, goal] = [
      fromOffset(shot ? 1 : 2, 2),
      fromOffset(
        shot || ["engine", "boom", "banner", "boulder"].includes(name)
          ? 5
          : [
                "barrel",
                "spill",
                "storm",
                "smoke",
                "hourglass",
                "fuse",
                "swap",
                "prick",
                "totem",
                "snowball",
                "dragon",
                "cannon",
                "snapjaw",
                "glove",
                "goat",
                "cake",
                "tub",
                "boomerang",
                "bed",
                "rod",
                "chilli",
                "rest",
                "bees",
              ].includes(name)
            ? 4
            : name === "cart"
              ? 1
              : 3,
        2,
      ),
    ];
    const battle = startBattle(pack, {
      board,
      sides: {
        attacker: {
          faction: factionOf(attacker).id,
          squads: [
            { id: "a1", unit: attacker, hex: start },
            { id: "a2", unit: target, hex: fromOffset(shot ? 1 : 2, shot ? 0 : 1) },
          ],
        },
        defender: {
          faction: (factionOf(target) === factionOf(attacker) ? two : factionOf(target)).id,
          squads: [{ id: "d1", unit: target, hex: goal }],
        },
      },
    });
    const blow = { type: "squadHit", squad: "a1", target: "d1", counter: false, absorbed: 0 };
    const own = { squad: "a1", target: "a2", ability: 0 };
    const barrel = fromOffset(3, 2);
    const slope = pack.terrain.find(({ slips }) => slips)?.slips;
    const spiked = pack.obstacles?.find(({ crash }) => crash);
    const engine = pack.obstacles?.find(({ fires }) => fires);
    const vat = pack.obstacles?.find(({ blast }) => blast?.poison);
    const jar = pack.obstacles?.find(({ blast }) => blast?.shocks);
    const burning = new Set(pack.terrain.filter(({ burns }) => burns).map(({ id }) => id));
    const pot = pack.obstacles?.find(({ blast }) => blast?.to && !burning.has(blast.to));
    const oiler = pack.obstacles?.find(({ blast }) => burning.has(blast?.to));
    const stone = pack.obstacles?.find(({ booms }) => booms?.pulls);
    const rock = pack.obstacles?.find(({ rams }) => rams);
    const gong = pack.obstacles?.find(({ booms }) => booms);
    const dam = pack.obstacles?.find(({ holds }) => holds);
    const table = pack.obstacles?.find(({ spins }) => spins);
    const glass = pack.obstacles?.find(({ mirrors }) => mirrors);
    const clock = pack.obstacles?.find(({ sands }) => sands);
    const smoker = pack.obstacles?.find(({ blast }) => blast?.smokes);
    const fuse = pack.obstacles?.find((one) => one.fuse?.lights);
    const trader = pack.obstacles?.find(({ swaps }) => swaps);
    const doll = pack.obstacles?.find(({ pricks }) => pricks);
    const totem = pack.obstacles?.find(({ serves }) => serves);
    const ball = pack.obstacles?.find(({ swells }) => swells);
    const sleeper = pack.obstacles?.find(({ dozes }) => dozes?.breath);
    const cannon = pack.obstacles?.find(({ hurls }) => hurls);
    const plant = pack.obstacles?.find(({ snaps }) => snaps);
    const boxed = pack.obstacles?.find(({ punches }) => punches);
    const goat = pack.obstacles?.find(({ spares }) => spares);
    const stand = pack.obstacles?.find(({ pelts }) => pelts);
    const tub = pack.obstacles?.find(({ spills }) => spills);
    const rack = pack.obstacles?.find(({ loops }) => loops);
    const bed = pack.obstacles?.find(({ naps }) => naps);
    const rod = pack.obstacles?.find(({ reels }) => reels);
    const chilli = pack.obstacles?.find(({ spices }) => spices);
    const cart = pack.obstacles?.find(({ rides }) => rides);
    const hive = pack.obstacles?.find(({ swarms }) => swarms);
    const cap = pack.obstacles?.find(({ bounces }) => bounces);
    const column = pack.obstacles?.find(({ topples }) => topples);
    const last = pack.obstacles?.find(({ id }) => id === engine?.fires.leaves);
    const raised = unitOf(attacker).abilities?.find(({ use }) => use === "summon")?.unit;
    const wall = pack.units.flatMap(({ abilities = [] }) => abilities).find(({ use }) => use === "raise");
    const events = {
      hit: [{ ...blow, damage: 6, health: 9 }],
      shot: [{ ...blow, damage: 6, health: 9 }],
      block: [{ ...blow, damage: 0, health: 15 }],
      rout: [
        { ...blow, damage: 15, health: 0 },
        { type: "squadRouted", squad: "d1" },
      ],
      blast: [{ type: "areaStruck", squad: "a1", target: goal, hexes: [goal] }],
      barrel: [
        { type: "obstacleBurst", squad: "a1", obstacle: "barrel", hex: barrel, hexes: [], shot: false },
      ],
      spill: [
        {
          ...{ type: "obstacleBurst", squad: "a1", obstacle: vat?.id, hex: barrel, hexes: [] },
          ...{ shot: false, gentle: true },
        },
        { type: "squadPoisoned", ...own, target: "d1", damage: 4, turns: 3 },
      ],
      storm: [
        {
          ...{
            type: "obstacleBurst",
            squad: "a1",
            obstacle: jar?.id,
            hex: barrel,
            shot: false,
            shocks: true,
          },
          hexes: [barrel, fromOffset(4, 2), fromOffset(4, 3), fromOffset(3, 3)],
        },
      ],
      frost: [
        {
          ...{ type: "obstacleBurst", squad: "a1", obstacle: pot?.id, hex: barrel, shot: false },
          hexes: [barrel, fromOffset(4, 2), fromOffset(3, 3)],
        },
      ],
      oil: [
        {
          ...{
            type: "obstacleBurst",
            squad: "a1",
            obstacle: oiler?.id,
            hex: barrel,
            shot: false,
            gentle: true,
          },
          hexes: [barrel, fromOffset(4, 2), fromOffset(3, 3)],
        },
      ],
      smoke: [
        {
          ...{ type: "obstacleBurst", squad: "a1", obstacle: smoker?.id, hex: barrel, shot: false },
          ...{
            gentle: true,
            hexes: [...board.values()].map(({ hex }) => hex).filter((hex) => distance(hex, barrel) <= 1),
          },
        },
        {
          ...{ type: "steamRose", until: 2, smoke: true },
          hexes: [...board.values()].map(({ hex }) => hex).filter((hex) => distance(hex, barrel) <= 1),
        },
      ],
      fuse: [
        {
          ...{ type: "fuseLit", squad: "a1", obstacle: fuse?.id, hex: barrel },
          leaves: fuse?.fuse.lights,
        },
      ],
      swap: [
        {
          ...{ type: "squadsSwapped", squad: "a1", target: "d1", obstacle: trader?.id, hex: barrel },
          ...{ from: start, to: goal },
        },
      ],
      prick: [
        {
          ...{ type: "dollPricked", squad: "a1", target: "d1", obstacle: doll?.id, hex: barrel },
          leaves: doll?.pricks.leaves ?? null,
        },
      ],
      snowball: [
        {
          ...{ type: "obstacleRolled", squad: "a1", obstacle: ball?.id, path: [barrel, fromOffset(4, 2)] },
          ...{ lost: false, leaves: ball?.swells.into },
        },
      ],
      dragon: [
        {
          ...{ type: "sleeperStirred", obstacle: sleeper?.id, hex: barrel, leaves: sleeper?.dozes.leaves },
          hexes: neighbours(barrel),
        },
        { type: "fireSpread", hexes: neighbours(barrel), harm: 5, until: 2 },
      ],
      cannon: [
        {
          ...{
            type: "squadHurled",
            squad: "a1",
            obstacle: cannon?.id,
            hex: barrel,
            leaves: cannon?.hurls.leaves,
          },
          ...{ from: fromOffset(2, 2), to: fromOffset(5, 2), hexes: neighbours(fromOffset(5, 2)) },
        },
      ],
      glove: [
        {
          ...{ type: "glovePunched", squad: "a1", obstacle: boxed?.id, hex: barrel },
          ...{ to: fromOffset(4, 2), leaves: boxed?.punches.leaves },
        },
        { type: "squadCarried", squad: "d1", path: [fromOffset(4, 2), fromOffset(5, 2), fromOffset(6, 2)] },
      ],
      cake: [
        {
          ...{ type: "cakeThrown", squad: "a1", obstacle: stand?.id, hex: barrel },
          ...{ to: fromOffset(4, 2), leaves: stand?.pelts.leaves },
        },
        { type: "squadStunned", squad: "a1", target: "d1" },
      ],
      boomerang: [
        {
          ...{ type: "boomerangThrown", squad: "a1", obstacle: rack?.id, hex: barrel },
          hexes: [fromOffset(4, 2), fromOffset(5, 2), fromOffset(5, 3), fromOffset(4, 4), fromOffset(4, 3)],
        },
        { type: "squadHit", squad: "a1", target: "d1", damage: 9, health: 11 },
      ],
      rod: [
        {
          ...{ type: "hookCast", squad: "a1", obstacle: rod?.id, hex: barrel },
          ...{ to: fromOffset(4, 2), leaves: rod?.reels.leaves },
        },
      ],
      chilli: [
        { type: "potTasted", squad: "a1", obstacle: chilli?.id, hex: barrel, leaves: chilli?.spices.leaves },
        { type: "weaponImbued", squad: "a1", target: "a1", attacks: 3, harm: 5 },
      ],
      bed: [
        { type: "bedUsed", squad: "a1", obstacle: bed?.id, hex: barrel, leaves: bed?.naps.leaves },
        { type: "squadHealed", squad: "a1", target: "a1", amount: 14, health: 20 },
        { type: "squadStunned", squad: "a1", target: "a1" },
      ],
      tub: [
        {
          ...{ type: "tubSpilled", squad: "a1", obstacle: tub?.id, hex: barrel },
          hexes: [4, 5].map((column) => fromOffset(column, 2)),
        },
        {
          ...{ type: "groundBurnt", hexes: [4, 5].map((column) => fromOffset(column, 2)) },
          ...{ to: tub?.spills.to, covered: true },
        },
        { type: "squadCarried", squad: "d1", path: [fromOffset(4, 2), fromOffset(5, 2), fromOffset(6, 2)] },
      ],
      goat: [
        {
          ...{ type: "squadHit", squad: "a1", target: "d1", damage: 0, absorbed: 0, health: 20 },
          ...{ counter: false, spared: true },
        },
        {
          ...{ type: "hitSpared", squad: "d1", obstacle: goat?.id, hex: barrel },
          leaves: goat?.spares.leaves,
        },
      ],
      snapjaw: [
        { type: "plantSnapped", squad: "a1", obstacle: plant?.id, hex: barrel, leaves: plant?.snaps.leaves },
        {
          ...{ type: "squadHarmed", squad: "a1", terrain: null, by: plant?.id },
          ...{ damage: 9, absorbed: 0, health: 12 },
        },
      ],
      totem: [
        {
          ...{ type: "totemTurned", squad: "a1", obstacle: totem?.id, hex: barrel, side: "attacker" },
          leaves: totem?.serves.turns.attacker,
        },
      ],
      hourglass: [
        {
          ...{ type: "glassTurned", squad: "a1", obstacle: clock?.id, hex: barrel },
          ...{ leaves: clock?.sands.leaves, backwards: true },
        },
      ],
      lodestone: [
        {
          ...{ type: "boomSounded", squad: "a1", obstacle: stone?.id, hex: barrel, pulls: true },
          ...{ radius: stone?.booms.radius, leaves: stone?.booms.leaves },
        },
      ],
      boulder: [
        {
          ...{ type: "obstacleRolled", squad: "a1", obstacle: rock?.id, path: [barrel, fromOffset(4, 2)] },
          lost: false,
        },
      ],
      heal: [{ type: "squadHealed", ...own, amount: 7, health: 20 }],
      shield: [{ type: "squadShielded", ...own, shield: 6 }],
      rouse: [{ type: "squadRoused", ...own, percent: 100 }],
      ward: [{ type: "squadWarded", ...own, hits: 3 }],
      ignite: [{ type: "weaponImbued", ...own, attacks: 2, harm: 6 }],
      chill: [{ type: "weaponImbued", ...own, attacks: 2, harm: 0 }],
      scare: [
        { type: "squadScared", ...own, target: "d1", path: [goal, fromOffset(6, 2), fromOffset(7, 2)] },
      ],
      darken: [
        {
          ...{ type: "hexesDarkened", squad: "a1", target: goal, until: 2 },
          hexes: [...board.values()].map(({ hex }) => hex).filter((hex) => distance(hex, goal) <= 1),
        },
      ],
      stun: [{ type: "squadStunned", ...own, target: "d1" }],
      summon: [
        {
          ...{ type: "squadSummoned", squad: "a1" },
          summoned: {
            ...battle.squads[0],
            ...{
              id: "called",
              unit: raised ?? target,
              hex: fromOffset(3, 1),
              origin: { by: "a1", of: null },
            },
          },
        },
      ],
      raise: [
        {
          ...{ type: "wallRaised", squad: "a1", obstacle: wall?.obstacle, until: 2 },
          hexes: [fromOffset(4, 1), fromOffset(4, 2), fromOffset(3, 3)],
        },
      ],
      poison: [{ type: "squadPoisoned", ...own, target: "d1", damage: 3, turns: 3 }],
      walk: [{ type: "squadMoved", squad: "a1", path: [start, fromOffset(2, 1), fromOffset(3, 1)] }],
      surrender: [
        { type: "sideRetreated", side: "defender", squad: "d1", damage: 6, health: 9 },
        { type: "battleEnded", winner: "attacker" },
      ],
      trap: [{ type: "trapSprung", squad: "d1", hex: goal, damage: 10, absorbed: 0, health: 5 }],
      crash: [
        {
          ...{ type: "squadCrashed", squad: "d1", by: "a1", hex: fromOffset(4, 2) },
          ...{ obstacle: spiked?.id, damage: 9, absorbed: 0, health: 6 },
        },
      ],
      banner: null,
      boom: [
        {
          ...{ type: "boomSounded", squad: "a1", obstacle: gong?.id, hex: barrel },
          ...{ radius: gong?.booms.radius, leaves: gong?.booms.leaves },
        },
      ],
      spin: [
        {
          ...{ type: "ringSpun", squad: "a1", obstacle: table?.id, hex: barrel, leaves: table?.spins.leaves },
          moves: [
            { id: "a1", from: fromOffset(2, 2), to: fromOffset(2, 1) },
            { id: "d1", from: goal, to: fromOffset(3, 3) },
          ],
        },
      ],
      // One hex of run-up, then whoever stands there goes along
      cart: [
        {
          ...{ type: "obstacleRolled", squad: "a1", obstacle: cart?.id, lost: false },
          path: track,
        },
      ],
      flood: [
        {
          type: "floodCame",
          changed: [2, 3, 4].map((row) => ({ hex: fromOffset(4, row), to: "stream-down" })),
        },
      ],
      bounce: [
        {
          ...{ type: "squadBounced", squad: "d1", by: null, obstacle: cap?.id, hex: barrel, lost: false },
          ...{ from: goal, to: fromOffset(1, 2) },
        },
      ],
      mirror: [
        {
          ...{
            type: "mirrorTurned",
            squad: "a1",
            obstacle: glass?.id,
            hex: barrel,
            leaves: glass?.mirrors.next,
          },
          hexes: [fromOffset(3, 3)],
        },
      ],
      geyser: [
        {
          type: "spoutsBlew",
          hexes: [fromOffset(3, 2)],
          changed: [2, 3].map((column) => ({
            hex: fromOffset(column, 2),
            to: pack.terrain.find(({ spouts }) => spouts?.to === 0 && !spouts.blows === (column === 3)).id,
          })),
          moves: [{ id: "d1", from: goal, to: fromOffset(4, 2) }],
        },
      ],
      sink: [{ type: "squadSank", squad: "d1", sunk: 2, lost: false }],
      sinkgone: [
        { type: "squadSank", squad: "d1", sunk: 3, lost: true },
        { type: "squadRouted", squad: "d1" },
      ],
      sinkpull: [
        { ...{ type: "squadRescued", squad: "a1", target: "d1" }, from: goal, to: fromOffset(1, 2) },
      ],
      raft: [
        {
          type: "raftsDrifted",
          moves: [2, 3].flatMap((column) =>
            [1, 2].map((row) => ({
              ...{ from: fromOffset(column, row), to: fromOffset(column + 2, row) },
              terrain: pack.terrain.find(({ floats }) => floats?.to === 0)?.id,
            })),
          ),
          left: [2, 3].flatMap((column) =>
            [1, 2].map((row) => ({
              hex: fromOffset(column, row),
              to: pack.terrain.find(({ floats }) => floats)?.floats.over,
            })),
          ),
        },
      ],
      avalanche: [
        {
          type: "snowSlid",
          changed: [
            ...[2, 3, 4].map((column) => ({ hex: fromOffset(column, 1), to: slope?.leaves })),
            ...[2, 3, 4, 5].flatMap((column) =>
              [2, 3].map((row) => ({ hex: fromOffset(column, row), to: slope?.buries })),
            ),
          ],
        },
        ...["a1", "d1"].map((squad) => ({
          ...{ type: "squadHarmed", squad, terrain: slope?.buries },
          ...{ damage: 6, absorbed: 0, health: 9 },
        })),
      ],
      bridge: [
        {
          type: "bridgeFell",
          hexes: [3, 4, 5].map((column) => fromOffset(column, 2)),
          to: pack.terrain.find(({ chasm }) => chasm)?.id,
        },
        { type: "squadFell", squad: "d1", deep: true, damage: 9, absorbed: 0, health: 0 },
        { type: "squadRouted", squad: "d1" },
      ],
      toss: [
        {
          ...{ type: "squadTossed", squad: "d1", by: "a1", lost: false },
          ...{ from: goal, to: fromOffset(5, 2) },
        },
      ],
      // One stands there, another one is about to be gone
      bees: [{ type: "swarmCame", squad: "d1", from: barrel, left: null, harm: 3 }],
      topple: [
        {
          ...{ type: "obstacleToppled", squad: "a1", obstacle: column?.id, hex: barrel },
          hexes: [fromOffset(4, 2), fromOffset(5, 2)],
        },
      ],
      engine: [
        {
          ...{ type: "engineFired", squad: "a1", obstacle: engine?.id, hex: barrel, leaves: last?.id },
          hexes: [fromOffset(4, 2), goal],
        },
        { ...blow, damage: 6, health: 9 },
      ],
      broken: [
        {
          ...{
            type: "groundBroke",
            squad: "a1",
            to: pack.units.find(({ id }) => id === attacker)?.upheaval?.to ?? null,
          },
          hexes: [...board.values()].map(({ hex }) => hex).filter((hex) => distance(hex, start) === 1),
        },
      ],
      rest: null,
      fire: null,
      dark: null,
    };
    if (!(name in events)) throw new Error(`No scene ${name}: ${Object.keys(events).join(" ")}`);
    const obstacle = pack.obstacles?.[0]?.id;
    const change = {
      a1: { boost: 100 },
      a2: { shield: 4, ward: 3 },
      d1: {
        poison: { damage: 2, turns: 2 },
        ...(name === "stun" && { stun: "coming" }),
        ...(name === "bees" && { swarm: 3 }),
        ...(name === "sink" && { sunk: 1 }),
        ...((name === "sinkgone" || name === "sinkpull") && { sunk: 2 }),
      },
    };
    const obstacles = name === "barrel" || name === "rest" ? { [hexKey(barrel)]: obstacle } : {};
    if (name === "bees" && hive) for (const at of [barrel, fromOffset(4, 1)]) obstacles[hexKey(at)] = hive.id;
    if (name === "spill" && vat) obstacles[hexKey(barrel)] = vat.id;
    if (name === "storm" && jar) obstacles[hexKey(barrel)] = jar.id;
    if (name === "frost" && pot) obstacles[hexKey(barrel)] = pot.id;
    if (name === "smoke" && smoker) obstacles[hexKey(barrel)] = smoker.id;
    if (name === "fuse" && fuse) obstacles[hexKey(barrel)] = fuse.id;
    if (name === "swap" && trader) obstacles[hexKey(barrel)] = trader.id;
    if (name === "prick" && doll) obstacles[hexKey(barrel)] = doll.id;
    if (name === "totem" && totem) obstacles[hexKey(barrel)] = totem.id;
    if (name === "snowball" && ball) obstacles[hexKey(barrel)] = ball.id;
    if (name === "dragon" && sleeper) obstacles[hexKey(barrel)] = sleeper.id;
    if (name === "cannon" && cannon) obstacles[hexKey(barrel)] = cannon.id;
    if (name === "snapjaw" && plant) obstacles[hexKey(barrel)] = plant.id;
    if (name === "glove" && boxed) obstacles[hexKey(barrel)] = boxed.id;
    if (name === "goat" && goat) obstacles[hexKey(barrel)] = goat.id;
    if (name === "cake" && stand) obstacles[hexKey(barrel)] = stand.id;
    if (name === "tub" && tub) obstacles[hexKey(barrel)] = tub.id;
    if (name === "boomerang" && rack) obstacles[hexKey(barrel)] = rack.id;
    if (name === "bed" && bed) obstacles[hexKey(barrel)] = bed.id;
    if (name === "rod" && rod) obstacles[hexKey(barrel)] = rod.id;
    if (name === "chilli" && chilli) obstacles[hexKey(barrel)] = chilli.id;
    if (name === "hourglass" && clock) obstacles[hexKey(barrel)] = clock.id;
    if (name === "oil" && oiler)
      for (const at of [barrel, fromOffset(4, 1)]) obstacles[hexKey(at)] = oiler.id;
    if (name === "lodestone" && stone) {
      const next = pack.obstacles.find(({ id }) => id === stone.booms.leaves);
      obstacles[hexKey(barrel)] = stone.id;
      obstacles[hexKey(fromOffset(4, 1))] = next.id;
      obstacles[hexKey(fromOffset(2, 1))] = next.booms?.leaves ?? next.id;
    }
    if (name === "spin" && table) obstacles[hexKey(barrel)] = table.id;
    if (name === "cart" && cart) obstacles[hexKey(barrel)] = cart.id;
    if (name === "flood" && dam) obstacles[hexKey(barrel)] = dam.id;
    const post = pack.obstacles?.find(({ tethers }) => tethers);
    if (name === "bridge" && post) obstacles[hexKey(fromOffset(2, 3))] = post.id;
    if (name === "mirror" && glass) {
      obstacles[hexKey(barrel)] = glass.id;
      obstacles[hexKey(fromOffset(0, 2))] = pack.obstacles.find(({ shines }) => shines?.to === 0).id;
    }
    if (name === "bounce" && cap) obstacles[hexKey(barrel)] = cap.id;
    if (name === "topple" && column)
      for (const at of [barrel, fromOffset(2, 1), fromOffset(4, 1)]) obstacles[hexKey(at)] = column.id;
    if (name === "boulder" && rock) {
      obstacles[hexKey(barrel)] = rock.id;
      obstacles[hexKey(fromOffset(4, 3))] = rock.id;
    }
    if (name === "crash" && spiked) obstacles[hexKey(fromOffset(4, 2))] = spiked.id;
    // The one that is fired, and beside it what becomes of it afterwards
    if (name === "engine" && last) {
      obstacles[hexKey(barrel)] = engine.id;
      obstacles[hexKey(fromOffset(4, 1))] = last.fires?.leaves ?? last.id;
    }
    const banner = pack.obstacles?.find(({ rallies }) => rallies);
    if (name === "banner" && banner) obstacles[hexKey(barrel)] = banner.id;
    // The same for the one that is struck: all its states
    if (name === "boom" && gong) {
      const next = pack.obstacles.find(({ id }) => id === gong.booms.leaves);
      obstacles[hexKey(barrel)] = gong.id;
      obstacles[hexKey(fromOffset(4, 1))] = next.id;
      obstacles[hexKey(fromOffset(2, 1))] = next.booms?.leaves ?? next.id;
    }
    const squads =
      name === "rest" || name === "bees"
        ? battle.squads.map((squad) => ({ ...squad, ...change[squad.id] }))
        : battle.squads;
    // d1 stands in it, a1 beside it
    const around = [goal, fromOffset(4, 2), fromOffset(3, 1), fromOffset(4, 1), fromOffset(3, 3)];
    const fires = Object.fromEntries(
      name === "fire" ? around.map((hex) => [hexKey(hex), { harm: 1, until: 9 }]) : [],
    );
    // One below d1, one that nobody has found yet
    const traps = Object.fromEntries(
      name === "trap"
        ? [goal, fromOffset(3, 1)].map((hex) => [hexKey(hex), { side: "attacker", harm: 1 }])
        : [],
    );
    const shades = Object.fromEntries(
      name === "dark" ? around.map((hex) => [hexKey(hex), { until: 9 }]) : [],
    );
    // What the signs above the figures look like
    const armed = squads.map((squad) =>
      name === "dark" && squad.side === "attacker"
        ? { ...squad, weapon: { attacks: 2, harm: squad.id === "a1" ? 6 : 0 } }
        : squad,
    );
    return { battle: { ...battle, squads: armed, obstacles, fires, traps, shades }, events: events[name] };
  };

  const parent = document.body.appendChild(document.createElement("div"));
  Object.assign(parent.style, { position: "fixed", inset: "0 auto auto 0" });
  Object.assign(parent.style, { width: `${width}px`, height: `${height}px` });
  const target = Object.assign(document.createElement("canvas"), {
    width: width * times.length,
    height: height * rows.length,
  });
  const pen = target.getContext("2d");
  rows.forEach(({ scene, place }, row) => {
    const { battle, events } = sceneOf(scene, place);
    const beat = events && beatsOf(battle, events)[0];
    const none = { targets: [], healed: [], chosen: null, reach: null, preview: null };
    const nothing = () => {};
    const board = new Board(parent, {
      ...{
        kit,
        models,
        ...kindsOf(pack.terrain),
        raysOf: (now) => raysOf(pack, now),
        theme,
        units: new Map(pack.units.map((unit) => [unit.id, unit])),
        might: () => "",
      },
      ...{ picture: { ...none, battle, motion: null }, onTick: nothing, onPoint: nothing },
      ...{ still: () => false, place },
    });
    board.setDetail(detail);
    board.eye.zoom({ x: width / 2, y: height * 0.45 }, Number(zoom));
    const canvas = parent.querySelector("canvas");
    times.forEach((time, column) => {
      // Up to the moment in small steps, because figures turn and blend
      for (let step = 0; step <= 12; step++) {
        const motion = beat && frameOf(beat, (time * step) / 12);
        board.present({ ...none, battle: motion?.battle ?? battle, motion });
        board.update(40);
      }
      pen.drawImage(canvas, column * width, row * height, width, height);
    });
    board.close();
  });
  return target.toDataURL("image/png").split(",")[1];
}

const out = resolve(repoRoot, values.out);
const problems = [];
let server;
try {
  server = await createServer({ root: repoRoot, logLevel: "error", server: { port: 0, host: "127.0.0.1" } });
  await server.listen();
  const { port } = server.httpServer.address();
  const run = async ({ send, evaluate, until }) => {
    await send("Page.navigate", { url: `http://127.0.0.1:${port}/` });
    await until(`Boolean(document.querySelector("#app > *"))`);
    const picture = await evaluate(`(${sheet})(${JSON.stringify(wish)})`);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, Buffer.from(picture, "base64"));
  };
  problems.push(...(await withPage(run, { timeout: 120_000 })));
} catch (error) {
  problems.push(error.message);
} finally {
  await server?.close();
}
if (problems.length > 0) fail(problems.join("\n✗ "));
console.log(`✓ ${out}`);
