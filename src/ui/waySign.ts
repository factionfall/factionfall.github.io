// Ground and obstacles that differ only in where they lead share a name. A sign behind it tells them apart where somebody chooses one of
// them, as in the workshop for puzzles.
import { obstacleDef, terrainDef } from "../core/rules.ts";
import { storyText } from "../i18n/i18n.ts";
import type { StoryPack } from "../story/types.ts";

/** In the order of DIRECTIONS (core/hex.ts), as a board lies that is seen from above. */
const ARROWS = ["→", "↗", "↖", "←", "↙", "↘"];
/** By the `axis` of a mirror: halfway between where the light comes from and where it goes. */
const MIRRORS: Readonly<Record<number, string>> = { 1: "/", 3: "|", 5: "\\" };

/** Where a current, slope, geyser or raft leads, also one that is still dry. Empty for all other ground. */
export function groundSign(story: StoryPack, terrain: string): string {
  const { flows, slips, spouts, floats, fills } = terrainDef(story, terrain);
  const to =
    (flows ?? slips ?? spouts ?? floats)?.to ?? (fills ? terrainDef(story, fills).flows?.to : undefined);
  return ARROWS[to ?? -1] ?? "";
}

export function obstacleSign(story: StoryPack, obstacle: string): string {
  const { shines, mirrors } = obstacleDef(story, obstacle);
  return (mirrors ? MIRRORS[mirrors.axis] : ARROWS[shines?.to ?? -1]) ?? "";
}

export const groundName = (story: StoryPack, terrain: string): string =>
  `${storyText(story.texts, `terrain.${terrain}`)} ${groundSign(story, terrain)}`.trim();

export const obstacleName = (story: StoryPack, obstacle: string): string =>
  `${storyText(story.texts, `obstacle.${obstacle}`)} ${obstacleSign(story, obstacle)}`.trim();
