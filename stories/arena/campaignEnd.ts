// The third act of the campaign: the tournament, those who are to pay for it, the king, and what lies under the Arena.
import type { ActDef, AllyDef, PersonDef } from "../../src/story/campaign.ts";
import type { MapDef } from "../../src/story/types.ts";
import { at, by, chose, only, outcasts, said } from "./campaignParts.ts";

export const endMaps = [
  {
    id: "great-arena",
    legend: { d: "sand", e: "red-sand", u: "dunes", x: "abyss", p: "spikes" },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 u0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 x0 d0 d0 p0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 e0 e0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 e0 e0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 p0 d0 d0 x0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 u0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
    ],
    obstacles: [
      { obstacle: "barrel", column: 7, row: 1 },
      { obstacle: "barrel", column: 6, row: 6 },
      { obstacle: "pillar", column: 4, row: 3 },
      { obstacle: "pillar", column: 9, row: 4 },
    ],
  },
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
] satisfies MapDef[];

export const endPeople = [{ id: "king", faction: "humans", unit: "humans.king" }] satisfies PersonDef[];

/** Whoever was treated kindly sends somebody, and whoever heard the truth comes of their own accord. */
const friends = (choice: string, kind: string, kindly: string, honest: string, truly: string): AllyDef[] => [
  { unit: kindly, when: chose(choice, kind) },
  { unit: truly, when: chose(choice, honest) },
];

/** The same army of each people, so that it does not matter whom somebody has left out: a line of three, one at the side, two behind. */
const peopleOf = (
  faction: string,
  ...[guard, fighter, champion, fast, shooter, caster]: readonly string[]
) => ({
  faction,
  squads: [
    at(`${faction}.${guard}.2`, 10, 3),
    at(`${faction}.${fighter}.2`, 10, 4),
    at(`${faction}.${fighter}.2`, 11, 2),
    at(`${faction}.${champion}.2`, 11, 5),
    at(`${faction}.${fast}`, 11, 6),
    at(`${faction}.${shooter}.2`, 12, 3),
    at(`${faction}.${caster}`, 12, 4),
  ],
});

export const factionfallAct = {
  id: "reckoning",
  chapters: [
    // Against the first people that was not visited. Whoever wins makes the others the last
    {
      id: "great-tournament",
      before: said(
        null,
        "king",
        "clause",
        only({ left: "red-banner" }, "king"),
        only({ left: "hot-stone" }, "king"),
        only({ left: "last-witness" }, "king"),
        only({ left: "small-print" }, "king"),
        only({ left: "three-rings" }, "king"),
        "tarka",
        "hedda",
      ),
      after: said("king", "clause", "king", "hedda", "tarka"),
      fire: said("ossip", "clause", "ossip", "hedda"),
      remarks: [{ round: 4, who: "king" }],
      battle: {
        map: "great-arena",
        attacker: {
          faction: outcasts,
          squads: [
            by("hedda", "humans.guard", 3, 3),
            by("tarka", "orcs.basher", 3, 4),
            by("clause", "demons.imp", 2, 2),
            by("vesh", "darkelves.assassin", 2, 6),
            by("ossip", "necromancers.caller", 1, 3),
            by("dagna", "dwarves.runesmith", 1, 4),
          ],
        },
        defender: peopleOf("necromancers", "boneguard", "skeleton", "reaper", "wraith", "archer", "plague"),
      },
      instead: [
        {
          when: { left: "red-banner" },
          defender: peopleOf("orcs", "basher", "brawler", "berserker", "hunter", "thrower", "shaman"),
        },
        {
          when: { left: "hot-stone" },
          defender: peopleOf(
            "dwarves",
            "shieldbearer",
            "axeman",
            "bombardier",
            "hammerer",
            "marksman",
            "runesmith",
          ),
        },
        {
          when: { left: "last-witness" },
          defender: peopleOf("darkelves", "warden", "blade", "assassin", "knifer", "archer", "witch"),
        },
        {
          when: { left: "small-print" },
          defender: peopleOf("demons", "horned", "imp", "fiend", "lasher", "spitter", "tormentor"),
        },
      ],
    },
    {
      id: "not-one",
      before: said(null, "king", "hedda", "king", "ossip", "tarka"),
      after: said(null, "vesh", "king", "clause", "hedda"),
      fire: said("tarka", "dagna", "vesh", "tarka"),
      remarks: [
        { round: 2, who: "vesh" },
        { round: 3, who: "tarka" },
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
          faction: "humans",
          squads: [
            at("humans.champion.3", 11, 3),
            at("humans.guard.3", 10, 4),
            at("humans.swordsman.2", 10, 2),
            at("humans.swordsman.2", 10, 5),
            at("humans.swordsman.2", 11, 4),
            at("humans.lancer.2", 11, 1),
            at("humans.lancer.2", 11, 6),
            at("humans.crossbow.2", 12, 2),
            at("humans.crossbow.2", 12, 5),
            at("humans.priest.2", 12, 4),
            at("humans.grenadier.2", 12, 3),
            at("humans.goliath.2", 11, 5),
          ],
        },
      },
    },
  ],
} satisfies ActDef;
