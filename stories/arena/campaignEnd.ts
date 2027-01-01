// How the campaign ends: the last of the king's columns, with which the second act is over, then the king and what lies under the Arena.
import type { ActDef, AllyDef, ChapterDef, PersonDef } from "../../src/story/campaign.ts";
import type { MapDef } from "../../src/story/types.ts";
import { at, by, chose, outcasts, said, tired } from "./campaignParts.ts";
import { crown } from "./campaignRealm.ts";

export const endMaps = [
  // Those who are to pay stand behind the company. Friends come over the wall at the top
  {
    id: "last-wall",
    legend: { h: "heath", m: "moss", u: "rubble", p: "spikes" },
    rows: [
      "h0 h0 h0 h0 h0 h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 m1 m1 h0 h0 h0 h0 u0 h0 h0 h0 h0 h0",
      "h0 h0 m1 m1 h0 h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 m1 m1 h0 h0 p0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 m1 m1 h0 h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 m1 m1 h0 h0 p0 h0 u0 h0 h0 h0 h0 h0",
      "h0 h0 m1 m1 h0 h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0 h0 h0 h0 h0 h0",
    ],
    obstacles: [
      { obstacle: "wall", column: 4, row: 2 },
      { obstacle: "wall", column: 4, row: 5 },
      { obstacle: "barrel", column: 7, row: 2 },
      { obstacle: "barrel", column: 8, row: 6 },
    ],
  },
  // The same hall as before, with the floor that the king has had made for this evening
  {
    id: "open-floor",
    legend: { f: "flagstone", r: "rubble", x: "abyss", i: "grate" },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 i0 i0 f0 f0 r0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 i0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 x0 x0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 i0 f0 f0 f0 f0",
      "f0 f0 f0 f0 i0 i0 f0 f0 r0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [
      { obstacle: "spike-lever", column: 3, row: 1 },
      { obstacle: "spike-lever", column: 8, row: 5 },
      { obstacle: "pillar", column: 4, row: 3 },
      { obstacle: "barrel", column: 7, row: 1 },
      { obstacle: "barrel", column: 7, row: 5 },
    ],
  },
  // The stone in the middle, and columns that have been waiting for a push for three hundred years
  {
    id: "under-arena",
    legend: { a: "ash", g: "graves", r: "rubble", m: "rune-shield", x: "abyss" },
    rows: [
      "x0 a0 a0 a0 a0 a0 a0 a0 a0 a0 a0 a0 x0",
      "a0 a0 a0 a0 a0 a0 g0 a0 a0 a0 a0 a0 a0",
      "a0 a0 a0 r0 a0 a0 a0 a0 a0 r0 a0 a0 a0",
      "a0 a0 a0 a0 a0 a0 a1 a0 a0 a0 a0 a0 a0",
      "a0 a0 a0 m0 a0 a0 a0 a0 a0 a0 a0 a0 a0",
      "a0 a0 a0 a0 a0 a0 g0 a0 a0 a0 a0 a0 a0",
      "x0 a0 a0 a0 a0 a0 a0 a0 a0 a0 a0 a0 x0",
    ],
    obstacles: [
      { obstacle: "loose-column", column: 5, row: 1 },
      { obstacle: "loose-column", column: 8, row: 1 },
      { obstacle: "loose-column", column: 4, row: 5 },
      { obstacle: "loose-column", column: 8, row: 5 },
    ],
  },
] satisfies MapDef[];

export const endPeople = [{ id: "king", faction: "humans", unit: "humans.king" }] satisfies PersonDef[];

/** Whoever was treated kindly sends somebody, and whoever heard the truth comes of their own accord. */
const friends = (choice: string, kind: string, kindly: string, honest: string, truly: string): AllyDef[] => [
  { unit: kindly, when: chose(choice, kind) },
  { unit: truly, when: chose(choice, honest) },
];

/** The last of the king's columns (`columns` in campaignRealm.ts). */
export const lastWall = {
  id: "not-one",
  band: true,
  boss: true,
  before: said(null, "king", "hedda", "king", "ossip", "tarka"),
  after: said(null, "vesh", "king", "clause", "hedda"),
  fire: said("tarka", "dagna", "vesh", "tarka"),
  remarks: [
    { round: 2, who: "vesh" },
    { round: 3, who: "tarka", helped: true },
  ],
  rises: ["hedda", "tarka", "dagna", "vesh", "clause", "ossip"],
  allies: {
    round: 3,
    squads: [
      ...friends("who-struck", "silent", "orcs.brawler", "told", "orcs.hunter"),
      ...friends("cracked-seal", "mended", "dwarves.shieldbearer", "told", "dwarves.axeman"),
      ...friends("double-game", "kept", "darkelves.archer", "exposed", "darkelves.blade"),
      ...friends("contract", "signed", "demons.horned", "torn", "demons.imp"),
      ...friends("oldest-dead", "asked", "necromancers.boneguard", "freed", "necromancers.skeleton"),
      ...friends("crowd", "spared", "humans.guard", "told", "humans.swordsman"),
    ],
  },
  battle: {
    map: "last-wall",
    task: { kind: "hold", side: "attacker", rounds: 7 },
    attacker: {
      faction: outcasts,
      squads: [
        by("hedda", "humans.guard", 3, 3),
        by("tarka", "orcs.basher", 3, 4),
        by("clause", "demons.imp", 3, 2),
        by("vesh", "darkelves.assassin", 3, 6),
        by("ossip", "necromancers.caller", 2, 3),
        by("dagna", "dwarves.runesmith", 2, 4),
      ],
    },
    defender: {
      faction: crown,
      squads: [
        at("humans.champion", 11, 3),
        at("humans.guard", 10, 4),
        at("humans.swordsman", 10, 2),
        at("humans.crossbow", 12, 2),
        at("humans.priest", 12, 4),
        tired(at("humans.lancer", 11, 1), 12),
      ],
    },
  },
} satisfies ChapterDef;

export const factionfallAct = {
  id: "reckoning",
  chapters: [
    {
      id: "iron-sums",
      band: true,
      boss: true,
      before: said(null, "king", "hedda", "king", "tarka", "king"),
      after: said("king", "hedda", "king", "clause", "ossip"),
      fire: said("vesh", "clause", "dagna", "hedda"),
      remarks: [{ round: 3, who: "king" }],
      battle: {
        map: "open-floor",
        attacker: {
          faction: outcasts,
          squads: [
            by("hedda", "humans.guard", 2, 3),
            by("tarka", "orcs.basher", 2, 4),
            by("clause", "demons.imp", 2, 2),
            by("vesh", "darkelves.assassin", 1, 5),
            by("ossip", "necromancers.caller", 1, 3),
            by("dagna", "dwarves.runesmith", 1, 4),
          ],
        },
        defender: {
          faction: crown,
          squads: [
            tired(by("king", "humans.king", 10, 3), 54),
            at("humans.swordsman", 9, 3),
            at("humans.crossbow", 11, 2),
          ],
        },
      },
    },
    // Whom the company has sent into the dust: units of every people, and the first of them is the first who fell. Many, but the sand has
    // worn them down
    {
      id: "under-the-sand",
      band: true,
      boss: true,
      before: said(null, "ossip", "brogh", "tarka", "dagna", "ossip"),
      after: {
        ...said(null, "brogh", "tarka", "brogh", "clause", "king", "hedda"),
        choice: {
          id: "last-clause",
          options: ["renewed", "seventh", "released"],
          needs: {
            renewed: {
              least: 2,
              of: [
                chose("who-struck", "silent"),
                chose("cracked-seal", "mended"),
                chose("double-game", "kept"),
                chose("contract", "signed"),
                chose("oldest-dead", "asked"),
                chose("crowd", "spared"),
              ],
            },
            released: {
              least: 2,
              of: [
                chose("who-struck", "told"),
                chose("cracked-seal", "told"),
                chose("double-game", "exposed"),
                chose("contract", "torn"),
                chose("oldest-dead", "freed"),
                chose("crowd", "told"),
              ],
            },
          },
        },
      },
      remarks: [
        { round: 2, who: "ossip" },
        { round: 4, who: "brogh" },
      ],
      tallied: { least: 5, every: 9 },
      battle: {
        map: "under-arena",
        circle: { points: 4, at: [{ column: 6, row: 3 }] },
        attacker: {
          faction: outcasts,
          squads: [
            by("hedda", "humans.guard", 2, 3),
            by("tarka", "orcs.basher", 2, 4),
            by("clause", "demons.imp", 2, 2),
            by("vesh", "darkelves.assassin", 1, 5),
            by("ossip", "necromancers.caller", 1, 3),
            by("dagna", "dwarves.runesmith", 1, 4),
          ],
        },
        defender: {
          faction: "necromancers",
          squads: [
            by("brogh", "orcs.brawler.2", 10, 3),
            tired(at("humans.swordsman", 10, 2), 14),
            tired(at("dwarves.axeman", 10, 4), 18),
            tired(at("darkelves.archer", 11, 2), 10),
            tired(at("demons.imp", 10, 5), 15),
            tired(at("humans.guard", 10, 1), 17),
            tired(at("orcs.thrower", 11, 4), 12),
            tired(at("necromancers.skeleton", 11, 3), 15),
          ],
        },
      },
    },
  ],
} satisfies ActDef;
