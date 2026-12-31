import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { fixturesRoot, readPack } from "../../scripts/lib/stories.mjs";
import { checkPack, findStoryNames } from "../../scripts/lib/story-checks.mjs";

const dir = join(fixturesRoot, "mini");
const mini = await readPack(dir);

// Problems of `mini` after a change to a copy of it
function problemsAfter(change) {
  const pack = structuredClone(mini);
  change(pack);
  return checkPack(pack, dir).join("\n");
}

test("the fixture story has no problems", () => {
  assert.equal(
    problemsAfter(() => {}),
    "",
  );
});

const cycle = (changes) => (p) => {
  const to = { deck: "rubble" };
  p.modules = [{ module: "terrainCycle", first: 3, every: 5, days: 2, height: 0, to, harm: 20, ...changes }];
};
const spawns = (changes) => (p) => {
  cycle({})(p);
  const def = { count: 2, guarded: 1, finds: ["crate"], faction: "strays", armies: [["welder"]] };
  p.modules.push({ module: "neutralSpawns", ...def, ...changes });
};
const ladder = (change) => (p) => change(p.ladders[0]);
const first = (change) => (p) => change(p.campaigns[0].acts[0].chapters[0], p.campaigns[0]);
const second = (change) => (p) => change(p.campaigns[0].acts[0].chapters[1]);
const third =
  (change, visits) =>
  ({ campaigns: [{ acts }] }) => {
    acts[1].visits = visits;
    change(acts[1].chapters[1]);
  };
const task = (it) => (p) => (p.battles[0].task = it);
const boardTask = (it) => (p) => (p.boards[1].task = it);
const obstacle = (it) => (p) => p.obstacles.push(it);
const broken = {
  "battle about a banner that is not there": [
    task({ kind: "fetch", side: "attacker", to: [{ column: 0, row: 0 }] }),
    /battle\.drill: .*has nothing to fetch/,
  ],
  "banner that rolls": [
    obstacle({ id: "ball", carried: true, roll: 2 }),
    /obstacle\.ball: a banner is only carried/,
  ],
  "gate that never breaks": [
    obstacle({ id: "door", yields: { leaves: "door" } }),
    /obstacle\.door: a gate that never breaks/,
  ],
  "gate that leaves no gate": [
    obstacle({ id: "door", yields: { leaves: "slab" } }),
    /obstacle\.door: leaves "slab", which is no gate/,
  ],
  "battle with a gate that is none": [
    task({ kind: "raze", side: "attacker", at: [{ column: 1, row: 1 }] }),
    /battle\.drill: a gate that nobody can break/,
  ],
  "board with a circle and a task": [
    boardTask({ kind: "hold", side: "attacker", rounds: 6 }),
    /map\.airlock: a task and another way to win/,
  ],
  "board with a guest nobody knows": [
    boardTask({ kind: "escort", side: "attacker", unit: "nobody" }),
    /map\.airlock: the unknown guest "nobody"/,
  ],
  "battle with a way to nowhere": [
    task({ kind: "escort", side: "attacker", to: [{ column: 1, row: 1 }] }),
    /battle\.drill: slinger cannot arrive anywhere/,
  ],
  "battle to be held for no time": [
    task({ kind: "hold", side: "attacker", rounds: 0 }),
    /battle\.drill: hold for 0 rounds/,
  ],
  "battle in which everybody changes sides": [
    (p) => (p.battles[0].turncoats = { round: 2, squads: [0, 1] }),
    /battle\.drill: turncoats 0, 1 in round 2/,
  ],
  "campaign with a stranger": [
    first((c) => (c.battle.attacker.squads[0].who = "eve")),
    /chapter\.dock: nobody is called "eve"/,
  ],
  "company in the colours of its enemy": [
    first((c, all) => (all.faction = c.battle.attacker.faction = "violet")),
    /chapter\.dock: the company against itself/,
  ],
  "line after a choice nobody had": [
    second((c) => (c.before.lines[0].when.is = "forgive")),
    /line\.lock\.before: \{"choice":"mercy","is":"forgive"\} can never be/,
  ],
  "friend who can never have been won over": [
    second((c) => (c.allies = { round: 2, squads: [{ unit: "medic", when: { left: "dock" } }] })),
    /chapter\.lock: \{"left":"dock"\} can never be/,
  ],
  "friends who are there from the beginning": [
    second((c) => (c.allies = { round: 1, squads: [{ unit: "medic" }] })),
    /chapter\.lock: allies in round 1/,
  ],
  "enemies who grow onto each other": [
    third((c) => (c.more = [{ unit: "welder", column: 4, row: 1 }]), 2),
    /chapter\.moon, 3 won before: .*stand on the same hex/,
  ],
  "turning point after the end of the act": [
    (p) => (p.campaigns[0].acts[1].turn = { after: 2, talk: { lines: [{ who: "ada" }] } }),
    /act\.stars: turns after 2/,
  ],
  "choice with nothing left to choose": [
    first((c) => (c.after.choice.needs = { spare: { least: 2, of: [{ left: "moon" }] } })),
    /choice\.mercy: "spare" can never be open/,
  ],
  "epilogue that nobody decides": [
    first((_, all) => (all.epilogue = "mercy")),
    /campaign\.voyage: the last conversation does not decide the epilogue/,
  ],
  "circle beside the board": [
    (p) => (p.battles[0].circle = { points: 0, at: [{ column: 40, row: 1 }] }),
    /battle\.drill: 0 points\n.*battle\.drill: a circle that is not on the board/,
  ],
  "escort who may stay behind": [
    second((c) => (c.needs = [])),
    /chapter\.lock: without ada there is nobody to escort/,
  ],
  "remark before anything has happened": [
    second((c) => (c.remarks[0].round = 1)),
    /chapter\.lock: something is said before the second round/,
  ],
  "remark about help that never comes": [
    second((c) => (c.remarks[0].helped = true)),
    /chapter\.lock: something is said about help that never comes/,
  ],
  "line without a text": [
    first((c) => c.after.lines.push({ who: "ben" })),
    /texts\/en: "line\.dock\.after\.2" is missing/,
  ],
  "badges nobody can get": [
    ladder(
      (l) =>
        (l.badges = [
          { id: "one", goal: { of: "chasm", count: 0 } },
          { id: "one", goal: { of: "leader" } },
        ]),
    ),
    /badge one: count 0\n.*badge one twice\n.*nobody can get badge one/,
  ],
  "board with a cliff": [(p) => (p.boards[0].features[2].height = 2), /map\.arcade: rubble: height 2/],
  "music for nobody": [
    (p) => (p.look.music = { pink: { file: "music/pink.mp3" } }),
    /music: "pink" is no faction/,
  ],
  "music without its file": [
    (p) => (p.look.music = { amber: { file: "music/amber.mp3" } }),
    /look\/music\/amber\.mp3 is missing/,
  ],
  "ladder on an unknown map": [
    ladder((l) => (l.steps[1].map = "attic")),
    /ladder\.roster, amber: Unknown map "attic"/,
  ],
  "ladder nobody can join": [
    ladder((l) => (l.steps[0].joins = [7])),
    /ladder\.roster, amber: nobody can join before battle 1/,
  ],
  "army of one's own for nothing": [
    ladder((l) => (l.custom = { id: "mine", budget: { credits: 1 }, squads: [{ role: 0, rank: 1 }] })),
    /free\.mine: \w+(, \w+)* would cost nothing/,
  ],
  "laws that change nothing": [
    ladder(
      (l) =>
        (l.laws = [
          { id: "calm" },
          { id: "rough-floor", features: [{ terrain: "lawn", count: [1, 1], columns: [3, 4] }] },
        ]),
    ),
    /law calm changes nothing\n.*map\.law rough-floor: lawn is unknown/,
  ],
  "ways to nowhere": [
    ladder((l) => (l.ways = { from: 0, maps: ["attic"] })),
    /ways\.from 0\n.*fewer than two places\n.*a way to unknown map "attic"/,
  ],
  "wagers nobody would take": [
    ladder((l) => {
      const goals = [{ id: "all", goal: { of: "finish", division: 0 }, prize: { credits: 2 } }];
      l.wagers = { from: 1, offers: 2, stake: { credits: 2 }, goals };
    }),
    /wagers offer nothing\n.*wager all: nobody offers it\n.*wager all brings no more than its stake/,
  ],
  "ladder with a rank too high": [
    ladder((l) => (l.steps[0].foes = [{ role: 1, rank: 2 }])),
    /"slinger" has no rank 2/,
  ],
  "ladder with an unknown army": [
    ladder((l) => (l.armies.pink = ["welder"])),
    /ladder\.roster: unknown faction "pink"/,
  ],
  "ladder nobody can pay for": [
    ladder((l) => (l.start = { credits: 1 })),
    /ladder\.roster, amber: nobody can join before battle 1/,
  ],
  "ladder with an unknown reward": [
    ladder((l) => (l.steps[2].reward = { pearls: 1 })),
    /ladder\.roster: battle 3 names unknown resource "pearls"/,
  ],
  "ladder with a challenge that brings nothing": [
    ladder((l) => (l.challenges[1].reward = 0)),
    /challenge rough brings 0 %/,
  ],
  "choice between talents that are the same": [
    (p) => p.units.find(({ id }) => id === "welder").evolves.to.push("winch"),
    /welder can become launcher or winch, but their talents do not differ/,
  ],
  "ladder with a loss as reward": [ladder((l) => (l.experience.defeat = -1)), /experience\.defeat -1/],
  "ground that gives way to a wall": [
    (p) => (p.terrain.find(({ id }) => id === "hatch").gives = "bulkhead"),
    /terrain\.hatch: gives way to "bulkhead"/,
  ],
  "find with one choice": [(p) => p.finds[1].choices.pop(), /find\.pod: 1 choices, allowed: 2–3/],
  "find only for the rich": [
    (p) => (p.finds[1].choices[1].cost = { credits: 1 }),
    /find\.pod: no choice is open to everyone/,
  ],
  "choice nobody joins": [
    (p) => delete p.finds[1].choices[0].joins.violet,
    /find\.pod\.wake: nobody joins "violet"/,
  ],
  "choice without its text": [
    (p) => delete p.texts.de["find.crate.force"],
    /texts\/de: "find\.crate\.force" is missing/,
  ],
  "find on an outpost": [
    (p) => Object.assign(p.worlds[0].finds[0], { column: 2, row: 5 }),
    /crate on 2, 5: something else is there/,
  ],
  "spawns without a cycle": [
    (p) => {
      spawns({})(p);
      p.modules.shift();
    },
    /module\.neutralSpawns: needs the module terrainCycle/,
  ],
  "spawns of unknown finds": [spawns({ finds: ["gem"] }), /neutralSpawns: unknown find "gem"/],
  "spawns of a faction to play": [spawns({ faction: "amber" }), /"amber" is not a neutral faction/],
  "more guards than places": [spawns({ guarded: 3 }), /guarded 3 is not an integer from 0 to 2/],
  "skill of nobody": [(p) => (p.skills[0].faction = "strays"), /skill\.plating: no hero of "strays"/],
  "skill without effect": [(p) => delete p.skills[0].shield, /skill\.plating: does nothing/],
  "evolution nobody offers": [
    (p) => (p.units[0].evolves.to = ["medic"]),
    /unit\.welder: no city can have "medic"/,
  ],
  "unknown module": [(p) => (p.modules = [{ module: "weather" }]), /module\.weather is not in the catalogue/],
  "module without its texts": [cycle({}), /texts\/en: "module\.terrainCycle\.begins" is missing/],
  "cycle that never ends": [
    cycle({ days: 5 }),
    /module\.terrainCycle: every 5 is not an integer of at least 6/,
  ],
  "cycle to unknown terrain": [cycle({ to: { deck: "lava" } }), /terrainCycle names unknown terrain "lava"/],
  "changed ground nobody can fight on": [
    cycle({ to: { deck: "bulkhead" } }),
    /world\.yard has no battle map for "bulkhead"/,
  ],
  "battle on unknown map": [(p) => (p.battles[0].map = "moon"), /battle\.drill: Unknown map "moon"/],
  "practice battle without its lesson": [
    (p) => (p.battles[0].practice = true),
    /texts\/en: "battle\.drill\.lesson" is missing/,
  ],
  "battle of unknown faction": [
    (p) => (p.battles[0].attacker.faction = "nobody"),
    /battle\.drill: Unknown faction "nobody"/,
  ],
  "squad inside a wall": [
    (p) => Object.assign(p.battles[0].attacker.squads[0], { column: 1, row: 1 }),
    /battle\.drill: Squad a1 cannot stand on/,
  ],
  "figure of nothing": [
    (p) => (p.look.figures["unit.ghost"] = p.look.figures["unit.welder"]),
    /figures\.unit\.ghost: belongs to nothing/,
  ],
  "figure with a loose part": [
    (p) => (p.look.figures["unit.welder"].parts[0].bone = "wing"),
    /figures\.unit\.welder: unknown bone "wing"/,
  ],
  "bone in a circle": [
    (p) => (p.look.figures["unit.welder"].bones.body.parent = "arm"),
    /figures\.unit\.welder: bone "arm" hangs on itself/,
  ],
  "folder name": [(p) => (p.id = "other"), /differs from the folder/],
  "double id": [(p) => (p.factions[1].id = "deck"), /"deck" is used twice/],
  "no money": [(p) => (p.resources[0].role = "rare"), /no resource with the role "money"/],
  "free terrain": [(p) => (p.terrain[0].moveCost = 0), /terrain\.deck: moveCost 0/],
  "too much cover": [(p) => (p.terrain[0].cover = 101), /terrain\.deck: cover 101/],
  "own cost on unknown terrain": [
    (p) => (p.units[0].moveCosts = { lava: 1 }),
    /unit\.welder: moveCosts names unknown terrain "lava"/,
  ],
  "unknown ability": [
    (p) => (p.units[2].abilities[0].use = "fly"),
    /unit\.winch: ability 0 \(fly\) is not in the catalogue/,
  ],
  "ability without effect": [(p) => (p.units[2].abilities[1].distance = 0), /ability 1 \(push\): distance 0/],
  "ability with a broken range": [(p) => (p.units[2].abilities[0].range = -1), /\(pull\): range -1/],
  "ability with unknown terrain": [
    (p) => (p.units[4].abilities[1].to = "lava"),
    /\(changeTerrain\) names unknown terrain "lava"/,
  ],
  "blast onto itself": [
    (p) => (p.units[5].abilities[0].range = 1),
    /unit\.launcher: ability 0 \(blast\): range 1 is not larger than radius 1/,
  ],
  "broken reload": [(p) => (p.units[5].abilities[0].reload = 0), /\(blast\): reload 0/],
  "too many abilities": [
    (p) => p.units[2].abilities.push({ use: "heal", amount: 1 }),
    /unit\.winch: 3 abilities/,
  ],
  "free terrain for a unit": [(p) => (p.units[0].moveCosts = { deck: 0 }), /unit\.welder: moveCosts\.deck 0/],
  "unit without health": [(p) => (p.units[0].health = 0), /unit\.welder: health 0/],
  "broken hero value": [(p) => (p.heroes[0].power = 0), /hero\.foreman: power 0/],
  "hero without a faction": [(p) => (p.heroes[0].faction = "red"), /hero\.foreman: unknown faction "red"/],
  "too many spells": [(p) => p.heroes[0].spells.push("patch"), /hero\.foreman: 3 spells/],
  "unknown spell": [(p) => (p.heroes[0].spells[0] = "fly"), /hero\.foreman: unknown spell "fly"/],
  "spell without a hero": [
    (p) => {
      for (const hero of p.heroes) hero.spells = ["magnet"];
    },
    /spell\.patch: no hero has it/,
  ],
  "spell nobody can pay": [(p) => (p.spells[0].cost = 4), /never has the power for "magnet"/],
  "free spell": [(p) => (p.spells[0].cost = 0), /spell\.magnet: cost 0/],
  "spell without effect": [(p) => (p.spells[1].amount = 0), /spell\.patch \(heal\): amount 0/],
  "income of nothing": [
    (p) => (p.outposts[0].income.gems = 1),
    /outpost.workshop: income names unknown resource "gems"/,
  ],
  "guards who can be played": [
    (p) => (p.worlds[0].guards[0].faction = "violet"),
    /guards on 0, 5: "violet" is not a neutral faction/,
  ],
  "guards who keep up too much": [(p) => (p.worlds[0].guards[0].match = 500), /guards on 0, 5: match 500/],
  "free city of a player": [
    (p) => p.worlds[0].cities.push({ faction: "violet", column: 5, row: 3, slots: 2 }),
    /free city on 5, 3: "violet" is not a neutral faction/,
  ],
  "free city on an outpost": [
    (p) => p.worlds[0].cities.push({ faction: "strays", column: 2, row: 5, slots: 2 }),
    /free city on 2, 5: something else is there/,
  ],
  "guards behind a wall": [
    (p) => Object.assign(p.worlds[0].guards[0], { column: 3, row: 2 }),
    /nobody can get/,
  ],
  "no map for a battle": [(p) => (p.worlds[0].grounds = {}), /world.yard has no battle map for "deck"/i],
  "start inside a wall": [(p) => (p.worlds[0].starts[0].column = 3), /world.yard: foreman cannot stand/],
  "unknown terrain": [(p) => (p.maps[0].legend.d = "lava"), /unknown terrain "lava"/],
  "short row": [(p) => (p.maps[0].rows[1] = "d0 d0"), /row 1: 2 hexes, expected 5/],
  "too high": [(p) => (p.maps[0].rows[0] = "d4 d0 d0 d0 d0"), /row 0: "d4"/],
  "unknown letter": [(p) => (p.maps[0].rows[0] = "x0 d0 d0 d0 d0"), /row 0: "x0"/],
  "board that is not fair": [(p) => (p.boards[0].rows = 7), /map\.arcade: 7 rows/],
  "board without ground": [(p) => (p.boards[0].ground = "bulkhead"), /nobody can stand on "bulkhead"/],
  "obstacle where an army stands": [
    (p) => (p.boards[0].features[1].columns = [2, 4]),
    /map\.arcade: slab: columns 2,4/,
  ],
  "board with too much on it": [
    (p) => (p.boards[0].features[1].count = [30, 30]),
    /too little room for slab/,
  ],
  "missing text": [(p) => delete p.texts.de["terrain.deck"], /texts\/de: "terrain\.deck" is missing/],
  "left-over text": [(p) => (p.texts.en["terrain.lava"] = "Lava"), /"terrain\.lava" belongs to nothing/],
  "only one level named": [
    (p) => (p.texts.en["difficulty.easy"] = "Drizzle"),
    /texts\/en: "difficulty\.hard" is missing/,
  ],
  "empty chest": [
    (p) => (p.obstacles.find(({ loot }) => loot).loot = {}),
    /obstacle\.safe: the chest is empty/,
  ],
  "captive for one side only": [
    (p) => delete p.obstacles.find(({ captive }) => captive).captive.units.violet,
    /obstacle\.cell: no captive for "violet"/,
  ],
  "ground that burns down to nothing": [
    (p) => (p.terrain.find(({ burns }) => burns).burns.to = "shaft"),
    /terrain\.weed: burns down to "shaft"/,
  ],
  "ground that spreads onto itself": [
    (p) => (p.terrain.find(({ spreads }) => spreads).spreads.onto = "weed"),
    /terrain\.weed: spreads onto "weed"/,
  ],
  "engine that becomes something unknown": [
    (p) => (p.obstacles.find(({ fires }) => fires).fires.leaves = "nothing"),
    /obstacle\.rail: leaves the unknown obstacle "nothing"/,
  ],
  "vat that does nothing": [
    (p) => (p.obstacles.find(({ blast }) => blast?.poison).blast.poison = undefined),
    /obstacle\.vat: attack 0 is not a positive integer/,
  ],
  "pot that covers the ground with something that hurts": [
    (p) => (p.obstacles.find(({ blast }) => blast?.to).blast.to = "wires"),
    /obstacle\.chiller: covers the ground with "wires"/,
  ],
  "banner that does too much": [
    (p) => (p.obstacles.find(({ rallies }) => rallies).rallies = 150),
    /obstacle\.beacon: rallies 150 is not a percentage/,
  ],
  "gong that never breaks": [
    (p) => (p.obstacles.find(({ booms }) => booms).booms.leaves = "klaxon"),
    /obstacle\.klaxon: a gong that never breaks/,
  ],
  "column that also rolls": [
    (p) => {
      const mast = p.obstacles.find(({ topples }) => topples);
      Object.assign(mast, { roll: 2, topples: { reach: 0, attack: 8 } });
    },
    /obstacle\.mast: a column only falls over[\s\S]*obstacle\.mast: reach 0 is not a positive integer/,
  ],
  "cushion that hurts": [
    (p) => (p.obstacles.find(({ bounces }) => bounces).crash = 3),
    /obstacle\.cushion: what throws back stays where it is and does no harm/,
  ],
  "onslaught without an army": [
    (p) =>
      (p.ladders[0].onslaught = {
        ...{ waves: 0, every: 3, rest: 5, first: { credits: 0 }, more: {}, boss: 2 },
        places: ["nowhere"],
      }),
    /onslaught without custom or bosses[\s\S]*waves 0[\s\S]*unknown map "nowhere"[\s\S]*nobody of amber/,
  ],
  "treasure without a chest": [
    (p) =>
      (p.ladders[0].treasure = {
        from: 1,
        chance: 50,
        features: [{ obstacle: "drum", count: [1, 1], columns: [3, 4] }],
      }),
    /ladder\.roster: treasure without a chest/,
  ],
  "missing language": [(p) => delete p.texts.de, /texts\/de is missing/],
  "unknown texture": [
    (p) => (p.look.theme.terrain.deck.texture = "lawn"),
    /theme\.terrain\.deck: unknown texture "lawn"/,
  ],
  "missing colour": [(p) => delete p.look.theme.terrain.deck, /theme\.terrain: "deck" is missing/],
  "bad colour": [(p) => (p.look.theme.colours.text = "red"), /colours\.text: "red"/],
  "low contrast": [(p) => (p.look.theme.colours.text = "#171b2e"), /text on surface has contrast 1\.0/],
  "faction hard to see": [
    (p) => (p.look.theme.factions.violet.colour = p.look.theme.colours.surface),
    /factions\.violet on surface has contrast 1\.0, needed: 3/,
  ],
  "missing image": [(p) => (p.look.assets["faction.violet"] = "no.svg"), /look\/no\.svg is missing/],
  "left-over image": [(p) => (p.look.assets = {}), /look\/amber\.svg is not in assets/],
  "image outside": [(p) => (p.look.assets["faction.violet"] = "../story.ts"), /outside look/],
};
for (const [name, [change, expected]] of Object.entries(broken)) {
  test(`finds: ${name}`, () => assert.match(problemsAfter(change), expected));
}

test("finds story names in code, but neither in comments nor as everyday words", () => {
  const names = (source) => findStoryNames(source, [mini]).map(({ line, name }) => `${line} ${name}`);
  assert.deepEqual(names('/* mini\n */ const a = 1; // amber\nif (id === "violet") amber();'), [
    "3 amber",
    "3 violet",
  ]);
  assert.deepEqual(names('t("terrain.deck"); f("deck")'), ["1 deck"]);
  assert.deepEqual(names('const parts = "spare parts here"; minimum(); "http://x" + mini'), ["1 mini"]);
});
