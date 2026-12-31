// The second act of the campaign: twenty rounds until the king is there, and six peoples to be won until then, each at home, with a
// leader, a goal and a decision. Every decision is between what is kind and what is true, and both lead to one of the endings
// (campaignEnd.ts). The map with everything else on it: campaignRealm.ts. Of the attackers only the places count: an army of one people
// takes them, and Tilda comes along (`band`).
import type { ActDef, PersonDef } from "../../src/story/campaign.ts";
import type { MapDef } from "../../src/story/types.ts";
import { lastWall } from "./campaignEnd.ts";
import { at, by, chose, only, outcasts, said, tired } from "./campaignParts.ts";
import { crown, kingsColumns, twentyRounds } from "./campaignRealm.ts";

export const sealMaps = [
  // Red sand in the middle, and the banner behind it: nobody has to stay for the whole fight
  {
    id: "clan-camp",
    legend: { d: "sand", e: "red-sand", u: "dunes" },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 u0 d0 d0 d0 d0 d0 d0 u0 d0 d0",
      "d0 d0 d0 d0 d0 e0 e0 e0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 e0 e0 e0 e0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 e0 e0 e0 d0 d0 d0 d0 d0",
      "d0 d0 d0 u0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
    ],
    obstacles: [
      { obstacle: "clan-colours", column: 9, row: 3 },
      { obstacle: "wall", column: 8, row: 1 },
      { obstacle: "wall", column: 8, row: 5 },
      { obstacle: "barrel", column: 7, row: 1 },
    ],
  },
  // Two tracks across the way to the chamber on the left, and a cart at the end of each
  {
    id: "seal-mine",
    legend: { f: "flagstone", r: "cart-rails", b: "rubble", x: "abyss" },
    rows: [
      "f0 f0 f0 f0 f0 r0 f0 f0 r0 f0 f0 f0",
      "f0 f0 f0 f0 f0 r0 f0 f0 r0 f0 f0 f0",
      "f0 f0 b0 f0 f0 r0 f0 b0 r0 f0 f0 f0",
      "f0 f0 f0 f0 f0 r0 f0 f0 r0 f0 f0 f0",
      "f0 f0 b0 f0 f0 r0 x0 f0 r0 f0 f0 f0",
      "f0 f0 f0 f0 f0 r0 f0 f0 r0 f0 f0 f0",
      "f0 f0 f0 f0 f0 r0 f0 f0 r0 f0 f0 f0",
    ],
    obstacles: [
      { obstacle: "wall", column: 3, row: 1 },
      { obstacle: "wall", column: 3, row: 5 },
      { obstacle: "mine-cart", column: 5, row: 1 },
      { obstacle: "mine-cart", column: 8, row: 5 },
      { obstacle: "barrel", column: 7, row: 3 },
    ],
  },
  // Firm ground in between, but never for long, and a mist that comes and goes
  {
    id: "misty-bank",
    legend: { m: "moss", o: "mud", t: "thicket", x: "abyss" },
    rows: [
      "m0 m0 m0 m0 t0 m0 m0 m0 o0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 x0 m0 m0 m0 t0 m0 m0",
      "m0 m0 m0 o0 m0 m0 x0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 o0 m0 m0 m0 m0 o0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 x0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 t0 m0 m0 m0",
      "m0 m0 m0 m0 t0 m0 m0 o0 m0 m0 m0 m0 m0",
    ],
    obstacles: [
      { obstacle: "palisade", column: 8, row: 2 },
      { obstacle: "palisade", column: 8, row: 4 },
      { obstacle: "barrel", column: 7, row: 5 },
    ],
  },
  // Time is short, so the ground has to help: one of the two in each pair boils, and in front of each lies a hole
  {
    id: "contract-field",
    legend: {
      m: "moss",
      e: "geyser-east",
      h: "geyser-east-hot",
      w: "geyser-west",
      v: "geyser-west-hot",
      x: "abyss",
      a: "shallows",
    },
    rows: [
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 h0 x0 m0 m0 m0 m0 m0",
      "m0 m0 m0 a0 m0 m0 m0 m0 w0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 e0 m0 m0 m0 m0 a0 m0 m0 m0",
      "m0 m0 m0 m0 m0 x0 v0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
    ],
    obstacles: [{ obstacle: "barrel", column: 7, row: 3 }],
  },
  // Three circles of stones, each with something of its own: a tree that heals, a hill, and a keg close by
  {
    id: "quiet-grove",
    legend: { m: "moss", t: "thicket", o: "mud", x: "abyss" },
    rows: [
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 t0 m0 m0 m0 m0 m0 t0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 o0 m0 x0 m1 m1 m1 x0 m0 o0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 t0 m0 m0 m0 m0 m0 t0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
    ],
    obstacles: [
      { obstacle: "heal-tree", column: 4, row: 1 },
      { obstacle: "heal-tree", column: 8, row: 5 },
      { obstacle: "barrel", column: 8, row: 1 },
      { obstacle: "barrel", column: 4, row: 5 },
    ],
  },
  // The king is not at home, his guard is. A keg on each side of the hall
  {
    id: "empty-throne",
    legend: { f: "flagstone", r: "rubble", x: "abyss" },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 r0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 x0 x0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 r0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [
      { obstacle: "pillar", column: 4, row: 2 },
      { obstacle: "pillar", column: 4, row: 4 },
      { obstacle: "pillar", column: 7, row: 2 },
      { obstacle: "pillar", column: 7, row: 4 },
      { obstacle: "barrel", column: 5, row: 1 },
      { obstacle: "barrel", column: 6, row: 5 },
    ],
  },
] satisfies MapDef[];

export const sealPeople = [
  { id: "warlord", faction: "orcs", unit: "orcs.warlord" },
  { id: "runelord", faction: "dwarves", unit: "dwarves.runelord" },
  { id: "queen", faction: "darkelves", unit: "darkelves.queen" },
  { id: "scribe", faction: "humans", unit: "humans.priest" },
  { id: "overlord", faction: "demons", unit: "demons.overlord" },
  { id: "deathking", faction: "necromancers", unit: "necromancers.deathking" },
  { id: "eldest", faction: "necromancers", unit: "necromancers.archer" },
  { id: "reik", faction: "humans", unit: "humans.champion" },
] satisfies PersonDef[];

export const sixSeals = {
  id: "six-seals",
  realm: twentyRounds,
  before: said(null, "vesh", "hedda", "tarka", "dagna", "clause", "hedda"),
  turn: { after: 2, tallies: true, talk: said("clause", "dagna", "clause", null, "ossip", "tarka", "hedda") },
  chapters: [
    {
      id: "red-banner",
      band: true,
      before: said(null, "warlord", "tarka", "warlord", "clause", "hedda"),
      after: {
        ...said("warlord", "tarka", "warlord", "warlord", "hedda"),
        choice: { id: "who-struck", options: ["silent", "told"] },
      },
      fire: said(
        only(chose("who-struck", "silent"), "hedda"),
        only(chose("who-struck", "silent"), "tarka"),
        only(chose("who-struck", "told"), "hedda"),
        only(chose("who-struck", "told"), "tarka"),
        "clause",
        "tarka",
      ),
      remarks: [{ round: 2, who: "warlord" }],
      rises: ["tarka", "vesh"],
      battle: {
        map: "clan-camp",
        task: { kind: "fetch", side: "attacker", to: [1, 2, 3, 4, 5].map((row) => ({ column: 0, row })) },
        attacker: {
          faction: outcasts,
          squads: [
            by("hedda", "humans.guard", 2, 3),
            by("tarka", "orcs.basher", 2, 2),
            by("clause", "demons.imp", 2, 4),
            by("vesh", "darkelves.assassin", 1, 1),
            by("ossip", "necromancers.caller", 1, 3),
            by("dagna", "dwarves.runesmith", 1, 4),
          ],
        },
        defender: {
          faction: "orcs",
          squads: [
            tired(by("warlord", "orcs.warlord", 10, 3), 64),
            at("orcs.brawler", 8, 2),
            at("orcs.brawler", 8, 4),
            at("orcs.thrower", 11, 2),
          ],
        },
      },
      more: [at("orcs.shaman", 11, 4)],
    },
    // Dagna is at work meanwhile, so she does not fight
    {
      id: "hot-stone",
      band: true,
      before: said(null, "runelord", "dagna", "runelord", "dagna", "hedda"),
      after: {
        ...said("dagna", "runelord", "dagna", "runelord", "dagna"),
        choice: { id: "cracked-seal", options: ["mended", "told"] },
      },
      fire: said(
        "ossip",
        only(chose("cracked-seal", "mended"), "dagna"),
        only(chose("cracked-seal", "told"), "dagna"),
        "vesh",
        "dagna",
      ),
      remarks: [
        { round: 3, who: "dagna" },
        { round: 6, who: "dagna" },
      ],
      rises: ["dagna", "hedda"],
      battle: {
        map: "seal-mine",
        task: { kind: "hold", side: "attacker", rounds: 6 },
        attacker: {
          faction: outcasts,
          squads: [
            by("hedda", "humans.guard", 3, 2),
            by("tarka", "orcs.basher", 3, 4),
            by("clause", "demons.imp", 3, 3),
            by("vesh", "darkelves.assassin", 1, 2),
            by("ossip", "necromancers.caller", 1, 4),
          ],
        },
        defender: {
          faction: "dwarves",
          squads: [
            tired(by("runelord", "dwarves.runelord", 9, 3), 64),
            at("dwarves.axeman", 9, 1),
            at("dwarves.shieldbearer", 9, 2),
            at("dwarves.marksman", 10, 2),
            at("dwarves.marksman", 10, 4),
          ],
        },
      },
      more: [at("dwarves.hammerer", 10, 3)],
    },
    {
      id: "last-witness",
      band: true,
      before: said(null, "vesh", "queen", "scribe", "hedda", "queen"),
      after: {
        ...said("scribe", "scribe", "queen", "tarka", "vesh"),
        choice: { id: "double-game", options: ["kept", "exposed"] },
      },
      fire: said(
        "vesh",
        only(chose("double-game", "kept"), "hedda"),
        only(chose("double-game", "kept"), "vesh"),
        only(chose("double-game", "exposed"), "hedda"),
        only(chose("double-game", "exposed"), "vesh"),
        "ossip",
      ),
      remarks: [{ round: 2, who: "scribe" }],
      needs: ["scribe"],
      rises: ["vesh", "ossip"],
      battle: {
        map: "misty-bank",
        mist: { every: 2, sight: 2 },
        task: { kind: "escort", side: "attacker", to: [2, 3, 4].map((row) => ({ column: 12, row })) },
        attacker: {
          faction: outcasts,
          squads: [
            by("hedda", "humans.guard", 2, 3),
            by("tarka", "orcs.basher", 2, 4),
            by("clause", "demons.imp", 2, 2),
            by("vesh", "darkelves.assassin", 1, 1),
            by("ossip", "necromancers.caller", 1, 4),
            by("dagna", "dwarves.runesmith", 1, 2),
            by("scribe", "humans.priest", 0, 3),
          ],
        },
        defender: {
          faction: "darkelves",
          squads: [
            tired(by("queen", "darkelves.queen", 10, 3), 46),
            at("darkelves.blade", 8, 1),
            at("darkelves.warden", 9, 2),
            at("darkelves.archer", 11, 2),
          ],
        },
      },
      more: [at("darkelves.witch", 11, 4)],
    },
    // The only visit that has to be won by routing everybody, and in time: that is what the contract wants
    {
      id: "small-print",
      band: true,
      before: said(null, "overlord", "clause", "overlord", "clause", "tarka"),
      after: {
        ...said("overlord", "clause", "overlord", "clause", "ossip"),
        choice: { id: "contract", options: ["signed", "torn"] },
      },
      fire: said(
        "clause",
        only(chose("contract", "signed"), "dagna"),
        only(chose("contract", "signed"), "clause"),
        only(chose("contract", "torn"), "dagna"),
        only(chose("contract", "torn"), "clause"),
        "hedda",
      ),
      remarks: [
        { round: 3, who: "clause" },
        { round: 7, who: "overlord" },
      ],
      rises: ["clause", "tarka"],
      battle: {
        map: "contract-field",
        task: { kind: "hold", side: "defender", rounds: 9 },
        attacker: {
          faction: outcasts,
          squads: [
            by("hedda", "humans.guard", 2, 3),
            by("tarka", "orcs.basher", 2, 4),
            by("clause", "demons.imp", 2, 2),
            by("vesh", "darkelves.assassin", 1, 1),
            by("ossip", "necromancers.caller", 1, 3),
            by("dagna", "dwarves.runesmith", 1, 4),
          ],
        },
        defender: {
          faction: "demons",
          squads: [
            at("demons.horned", 8, 3),
            at("demons.imp", 9, 1),
            at("demons.spitter", 10, 2),
            at("demons.tormentor", 10, 4),
          ],
        },
      },
      more: [at("demons.imp", 9, 2)],
    },
    {
      id: "three-rings",
      band: true,
      before: said(null, "deathking", "ossip", "deathking", "clause", "ossip"),
      after: {
        ...said("eldest", "hedda", "eldest", "deathking", "eldest"),
        choice: { id: "oldest-dead", options: ["asked", "freed"] },
      },
      fire: said(
        "tarka",
        only(chose("oldest-dead", "asked"), "ossip"),
        only(chose("oldest-dead", "freed"), "ossip"),
        "tarka",
        "ossip",
      ),
      remarks: [{ round: 2, who: "deathking" }],
      rises: ["ossip", "dagna"],
      battle: {
        map: "quiet-grove",
        circle: {
          points: 4,
          at: [
            { column: 6, row: 1 },
            { column: 6, row: 3 },
            { column: 6, row: 5 },
          ],
        },
        attacker: {
          faction: outcasts,
          squads: [
            by("hedda", "humans.guard", 2, 2),
            by("tarka", "orcs.basher", 2, 4),
            by("clause", "demons.imp", 1, 1),
            by("vesh", "darkelves.assassin", 1, 5),
            by("ossip", "necromancers.caller", 1, 3),
            by("dagna", "dwarves.runesmith", 1, 4),
          ],
        },
        defender: {
          faction: "necromancers",
          squads: [
            tired(by("deathking", "necromancers.deathking", 10, 3), 60),
            at("necromancers.skeleton", 10, 2),
            at("necromancers.skeleton", 10, 4),
            at("necromancers.archer", 11, 4),
            at("necromancers.plague", 11, 2),
          ],
        },
      },
      more: [at("necromancers.reaper", 11, 3)],
    },
    // Whoever strikes at the captains alone leaves everybody else standing
    {
      id: "empty-chair",
      band: true,
      before: said(null, "wido", "hedda", "wido", "reik", "hedda"),
      after: {
        ...said("reik", "wido", "wido", "reik", "wido"),
        choice: { id: "crowd", options: ["spared", "told"] },
      },
      fire: said(
        "hedda",
        only(chose("crowd", "spared"), "ossip"),
        only(chose("crowd", "told"), "ossip"),
        "tarka",
        "hedda",
      ),
      remarks: [{ round: 2, who: "wido" }],
      rises: ["hedda", "clause"],
      battle: {
        map: "empty-throne",
        captains: { shield: 24 },
        attacker: {
          faction: outcasts,
          squads: [
            by("hedda", "humans.guard", 2, 3),
            by("tarka", "orcs.basher", 2, 4),
            by("clause", "demons.imp", 2, 2),
            by("vesh", "darkelves.assassin", 1, 1),
            by("ossip", "necromancers.caller", 1, 3),
            by("dagna", "dwarves.runesmith", 1, 4),
          ],
        },
        defender: {
          faction: crown,
          squads: [
            by("reik", "humans.champion.2", 10, 3),
            at("humans.swordsman", 9, 2),
            at("humans.guard", 9, 3),
            at("humans.crossbow", 10, 1),
            at("humans.priest", 11, 4),
          ],
        },
      },
      more: [at("humans.lancer", 10, 5)],
    },
    ...kingsColumns,
    lastWall,
  ],
} satisfies ActDef;
