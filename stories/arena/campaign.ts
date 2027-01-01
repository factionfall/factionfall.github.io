// The campaign "Factionfall": who, why and how it goes on is in docs/stories/arena-campaign.md. The first act
// is here, the others have files of their own.
// Measured with `npm run lessons -- --campaign`.
import type { CampaignDef } from "../../src/story/campaign.ts";
import type { MapDef } from "../../src/story/types.ts";
import { endMaps, endPeople, factionfallAct } from "./campaignEnd.ts";
import { at, by, outcasts, rowsOf, said, tired } from "./campaignParts.ts";
import { realmMaps, realmPeople } from "./campaignRealm.ts";
import { sealMaps, sealPeople, sixSeals } from "./campaignSeals.ts";

export const campaignMaps = [
  // The well itself heals whoever ends a turn in it, once
  {
    id: "old-well",
    legend: { g: "grass", s: "spring", h: "heath" },
    rows: [
      "g0 g0 g0 g0 h1 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 s0 g0 g0 g0 g0",
      "g0 g0 g0 g0 s0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 h1 h1 g0 g0 g0",
    ],
    obstacles: [{ obstacle: "crates", column: 6, row: 5 }],
  },
  // Cells on the left, the gate on the right, and two ways around the wall in the middle
  {
    id: "king-dungeon",
    legend: { f: "flagstone", r: "rubble", x: "abyss" },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 r0 f0 f0 f0",
      "f0 f0 f0 r0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 x0 x0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 r0 f0 f0 f0 f0 r0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [
      ...rowsOf("wall", 2, [0, 1, 5, 6]),
      ...rowsOf("wall", 6, [2, 4]),
      { obstacle: "barrel", column: 7, row: 1 },
      { obstacle: "thorn-post", column: 9, row: 5 },
    ],
  },
  // A hill to hold, and a long road
  {
    id: "night-crossroads",
    legend: { d: "sand", u: "dunes", m: "moss" },
    rows: [
      "d0 d0 d0 d0 d0 u0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 m1 m1 d0 d0 d0 d0 d0 u0 d0 d0 d0",
      "d0 m1 m1 m1 d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 m1 m1 m1 m1 d0 d0 d0 u0 d0 d0 d0 d0",
      "d0 m1 m1 m1 d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 m1 m1 d0 d0 u0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 u0 d0 d0 d0",
    ],
    obstacles: [
      { obstacle: "wall", column: 4, row: 1 },
      { obstacle: "wall", column: 4, row: 5 },
      { obstacle: "barrel", column: 7, row: 3 },
    ],
  },
  // A wall from edge to edge, and a gate that has been barred with crates: they break, and they burn
  {
    id: "king-armoury",
    legend: { f: "flagstone", r: "rubble", m: "rune-might" },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 r0 f0 f0 f0 f0 r0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 m0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 r0 f0 f0 f0 f0 r0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [
      ...rowsOf("wall", 6, [0, 1, 5, 6]),
      ...rowsOf("crates", 6, [2, 3, 4]),
      { obstacle: "ballista", column: 4, row: 3 },
      { obstacle: "barrel", column: 7, row: 3 },
    ],
  },
  ...sealMaps,
  ...realmMaps,
  ...endMaps,
] satisfies MapDef[];

export const factionfall = {
  id: "old-treaty",
  faction: outcasts,
  people: [
    { id: "hedda", faction: "humans", unit: "humans.guard" },
    { id: "tarka", faction: "orcs", unit: "orcs.basher" },
    { id: "dagna", faction: "dwarves", unit: "dwarves.runesmith" },
    { id: "vesh", faction: "darkelves", unit: "darkelves.assassin" },
    { id: "clause", faction: "demons", unit: "demons.imp" },
    { id: "ossip", faction: "necromancers", unit: "necromancers.caller" },
    { id: "poet", faction: "necromancers", unit: "necromancers.skeleton" },
    { id: "wido", faction: "humans", unit: "humans.swordsman" },
    { id: "brogh", faction: "orcs", unit: "orcs.brawler" },
    ...sealPeople,
    ...realmPeople,
    ...endPeople,
  ],
  company: ["hedda"],
  // Asked for by the maintainer on 2027-01-01: only bosses are as strong as the player
  limits: { usual: 80, boss: 100, squads: 6 },
  epilogue: "last-clause",
  badges: [
    { id: "first-page", goal: { of: "act", act: "the-well" } },
    { id: "landlady", grade: 2, goal: { of: "settlements", count: 5 } },
    { id: "not-one-bucket", grade: 2, goal: { of: "act", act: "six-seals" } },
    { id: "ending-renewed", grade: 2, goal: { of: "ending", option: "renewed" } },
    { id: "ending-seventh", grade: 2, goal: { of: "ending", option: "seventh" } },
    { id: "ending-released", grade: 2, goal: { of: "ending", option: "released" } },
    { id: "small-print-read", grade: 3, goal: { of: "level", least: "hard" } },
  ],
  acts: [
    {
      id: "the-well",
      chapters: [
        {
          id: "well-quarrel",
          before: said(null, "brogh", "hedda", "wido", "hedda", "brogh"),
          after: said(null, "hedda", "wido", "hedda", null),
          battle: {
            map: "old-well",
            attacker: {
              faction: outcasts,
              squads: [by("hedda", "humans.guard", 2, 2), by("wido", "humans.swordsman", 2, 3)],
            },
            defender: {
              faction: "orcs",
              // Tired from the way: the first battle should not go wrong
              squads: [
                { ...by("brogh", "orcs.brawler", 6, 2), health: 24 },
                { ...at("orcs.thrower", 7, 3), health: 14 },
              ],
            },
          },
        },
        {
          id: "cell-door",
          before: said(null, "ossip", "hedda", "ossip", "hedda", "ossip"),
          after: said(null, "wido", "hedda", "wido", "ossip"),
          fire: said("hedda", "ossip", "hedda", "ossip"),
          remarks: [{ round: 2, who: "ossip" }],
          joins: ["ossip"],
          rises: ["hedda"],
          needs: ["hedda"],
          battle: {
            map: "king-dungeon",
            task: { kind: "escort", side: "attacker", to: [2, 3, 4].map((row) => ({ column: 11, row })) },
            attacker: {
              faction: outcasts,
              squads: [
                by("ossip", "necromancers.caller", 1, 3),
                by("poet", "necromancers.skeleton", 2, 3),
                at("necromancers.skeleton", 2, 4),
                by("hedda", "humans.guard", 0, 5),
              ],
            },
            defender: {
              faction: "humans",
              squads: [
                at("humans.swordsman", 7, 2),
                at("humans.crossbow", 9, 3),
                { ...at("humans.swordsman", 10, 3), health: 20 },
              ],
            },
          },
        },
        {
          id: "blood-for-blood",
          before: said(null, "tarka", "hedda", "tarka", "ossip"),
          after: said(null, "tarka", "hedda", "tarka", "hedda"),
          fire: said("tarka", "hedda", "ossip", "hedda", "tarka"),
          remarks: [
            { round: 3, who: "tarka" },
            { round: 5, who: "hedda" },
          ],
          joins: ["tarka"],
          rises: ["ossip"],
          battle: {
            map: "night-crossroads",
            task: { kind: "hold", side: "attacker", rounds: 6 },
            turncoats: { round: 3, squads: [0, 1] },
            attacker: {
              faction: outcasts,
              squads: [
                by("hedda", "humans.guard", 3, 3),
                by("poet", "necromancers.skeleton", 3, 2),
                by("ossip", "necromancers.caller", 2, 3),
              ],
            },
            defender: {
              faction: "humans",
              squads: [
                by("tarka", "orcs.basher", 8, 2),
                at("orcs.brawler", 8, 4),
                at("humans.swordsman", 12, 3),
                at("humans.crossbow", 12, 1),
                tired(at("humans.crossbow", 12, 5), 10),
              ],
            },
          },
        },
        {
          id: "torn-page",
          before: said(null, "clause", "dagna", "hedda", "clause", "tarka"),
          after: said("dagna", "clause", "clause", "tarka", "vesh", "hedda"),
          fire: said("clause", "dagna", "vesh", "ossip"),
          remarks: [{ round: 2, who: "clause" }],
          joins: ["dagna", "clause", "vesh"],
          rises: ["tarka", "dagna", "clause"],
          needs: ["dagna"],
          battle: {
            map: "king-armoury",
            task: { kind: "escort", side: "attacker", to: [2, 3, 4].map((row) => ({ column: 11, row })) },
            attacker: {
              faction: outcasts,
              squads: [
                by("hedda", "humans.guard", 2, 2),
                by("tarka", "orcs.basher", 2, 4),
                by("clause", "demons.imp", 1, 1),
                by("ossip", "necromancers.caller", 1, 4),
                by("dagna", "dwarves.runesmith", 0, 3),
              ],
            },
            defender: {
              faction: "humans",
              squads: [
                at("humans.guard", 8, 3),
                at("humans.swordsman", 8, 4),
                at("humans.crossbow", 9, 2),
                at("humans.priest", 10, 3),
              ],
            },
          },
        },
      ],
    },
    sixSeals,
    factionfallAct,
  ],
} satisfies CampaignDef;
