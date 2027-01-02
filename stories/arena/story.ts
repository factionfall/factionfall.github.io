// The Arena: only battles, no world map. Factions, reasons and values: docs/stories/arena.md
import type { StoryPack, UnitDef } from "../../src/story/types.ts";
import { boards, boons, items, ladder } from "./arenas.ts";
import { campaignMaps, factionfall } from "./campaign.ts";
import { crown, robbers } from "./campaignRealm.ts";
import { riddles } from "./daily.ts";
import { bosses } from "./factions/bosses.ts";
import { orders } from "./factions/orders.ts";
import { robberUnits } from "./factions/robbers.ts";
import { summoned } from "./factions/summoned.ts";
import { units } from "./factions/units.ts";
import { heirlooms } from "./heirlooms.ts";
import { lessons, maps } from "./lessons.ts";
import { models } from "./look/models.ts";
import { music } from "./look/music.ts";
import { sounds } from "./look/sounds.ts";
import { theme } from "./look/theme.ts";
import { growths, perks } from "./perks.ts";
import { puzzleMaps, puzzles } from "./puzzles.ts";
import { obstacles, terrain } from "./terrain.ts";
import { de } from "./texts/de.ts";
import { en } from "./texts/en.ts";

/** All demons, whatever becomes of them: they stand in their own flames more often than anybody else. */
const bornInFire = (unit: UnitDef): UnitDef =>
  unit.id.startsWith("demons.") && !unit.firewalks ? { ...unit, fireproof: true } : unit;

export default {
  id: "arena",
  version: "0.1.0",
  engine: 1,
  resources: [
    { id: "coins", role: "money" },
    { id: "timber", role: "build" },
    { id: "ore", role: "build" },
    { id: "gems", role: "rare" },
    { id: "seals", role: "rare" },
    { id: "talent-points", role: "rare" },
  ],
  terrain,
  obstacles,
  factions: [
    ...Object.keys(ladder.armies).map((id) => ({
      id,
      orders: orders[id as keyof typeof orders],
      // With 6 squads a side that is every third round
      ...(id === "humans" && { morale: { full: 14, rout: 2 } }),
    })),
    // Of all six, and of none any more: only the campaign knows them, nobody can play them
    { id: factionfall.faction, neutral: true as const },
    { id: crown, neutral: true as const },
    { id: robbers, neutral: true as const },
  ],
  units: [...units, ...Object.values(bosses), ...summoned, ...robberUnits].map(bornInFire),
  spells: [],
  heroes: [],
  skills: [],
  maps: [...maps, ...puzzleMaps, ...campaignMaps],
  boards,
  items,
  perks,
  growths,
  heirlooms,
  boons,
  battles: [...lessons, ...puzzles],
  campaigns: [factionfall],
  ladders: [{ ...ladder, riddles }],
  outposts: [],
  finds: [],
  buildings: [],
  worlds: [],
  recipes: [],
  modules: [],
  texts: { en, de },
  look: { theme, assets: {}, models, sounds, music },
} satisfies StoryPack;
