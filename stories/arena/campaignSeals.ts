// The second act of the campaign: four of six peoples, each at home, with a leader, a goal and a decision. Every decision is between what
// is kind and what is true, and both lead to one of the endings (campaignEnd.ts).
import type { ActDef, PersonDef } from "../../src/story/campaign.ts";
import type { MapDef } from "../../src/story/types.ts";
import { at, by, chose, only, outcasts, said } from "./campaignParts.ts";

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
] satisfies MapDef[];

export const sealPeople = [{ id: "warlord", faction: "orcs", unit: "orcs.warlord" }] satisfies PersonDef[];

export const sixSeals = {
  id: "six-seals",
  visits: 1,
  chapters: [
    {
      id: "red-banner",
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
            by("warlord", "orcs.warlord", 10, 3),
            at("orcs.brawler", 8, 2),
            at("orcs.brawler", 8, 4),
            at("orcs.basher", 9, 4),
            at("orcs.thrower", 11, 2),
          ],
        },
      },
      more: [at("orcs.shaman", 11, 4), at("orcs.thrower", 11, 3), at("orcs.brawler", 9, 2)],
    },
  ],
} satisfies ActDef;
