// What an obstacle is good for, in words: beside the board and in the book of rules.
import { blowsUntil } from "../../core/battle/doze.ts";
import { blowsLeft } from "../../core/battle/hew.ts";
import { obstacleDef, terrainDef } from "../../core/rules.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { StoryPack } from "../../story/types.ts";
import { amountsText } from "../world/worldEventText.ts";
import { unitName } from "./names.ts";

/** `freed`: the unit that would come out of it. Null: that depends on who opens it. */
export function obstacleFacts(story: StoryPack, id: string, freed: string | null): string[] {
  const {
    shelter,
    roll,
    rams,
    blast,
    burns,
    breaks,
    yields,
    carried,
    crash,
    bounces,
    topples,
    spins,
    holds,
    tethers,
    rides,
    swarms,
    lever,
    loot,
    captive,
    fires,
    booms,
    rallies,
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
  } = obstacleDef(story, id);
  const nameOf = (terrain: string) => storyText(story.texts, `terrain.${terrain}`);
  const known = [
    ...(shelter ? [t("obstacle.shelter", { percent: shelter })] : []),
    ...(roll ? [t("obstacle.roll", { hexes: roll })] : []),
    ...(rams
      ? [t("obstacle.rams", { attack: rams.attack + rams.gains, gains: rams.gains, hexes: rams.force })]
      : []),
    ...(swells ? [t(swells.into ? "obstacle.swells" : "obstacle.swollen")] : []),
    ...(dozes ? [t("obstacle.dozes", { hexes: dozes.radius, blows: blowsUntil(story, id) })] : []),
    ...(hurls ? [t("obstacle.hurls", { hexes: hurls.reach, attack: hurls.attack })] : []),
    ...(punches
      ? [t("obstacle.punches", { hexes: punches.reach, attack: punches.attack, force: punches.force })]
      : []),
    ...(pelts ? [t("obstacle.pelts", { hexes: pelts.reach })] : []),
    ...(spills ? [t("obstacle.spills", { hexes: spills.reach, terrain: nameOf(spills.to) })] : []),
    ...(loops ? [t("obstacle.loops", { hexes: loops.side, attack: loops.attack })] : []),
    ...(naps ? [t("obstacle.naps", { heals: naps.heals })] : []),
    ...(reels ? [t("obstacle.reels", { hexes: reels.reach })] : []),
    ...(spices ? [t("obstacle.spices", { attacks: spices.attacks, harm: spices.harm })] : []),
    ...(spares ? [t(spares.butts ? "obstacle.butts" : "obstacle.spares", { hexes: spares.butts ?? 0 })] : []),
    ...(snaps ? [t("obstacle.snaps", { harm: snaps.harm })] : []),
    ...(digests !== undefined
      ? [t(obstacleDef(story, digests).snaps ? "obstacle.peckish" : "obstacle.digests")]
      : []),
    ...(blast?.attack && !fuse ? [t("obstacle.blast", { attack: blast.attack, radius: blast.radius })] : []),
    ...(blast?.shocks ? [t("obstacle.shocks")] : []),
    ...(blast?.to
      ? [
          t(terrainDef(story, blast.to).burns ? "obstacle.oils" : "obstacle.covers", {
            terrain: nameOf(blast.to),
          }),
        ]
      : []),
    ...(blast?.poison ? [t("obstacle.poison", { ...blast.poison, radius: blast.radius })] : []),
    ...(blast?.smokes ? [t("obstacle.smokes", { radius: blast.radius })] : []),
    ...(blast?.burn ? [t("abilityInfo.burn", { ...blast.burn })] : []),
    ...(lever ? [t("obstacle.lever", { one: nameOf(lever[0]), other: nameOf(lever[1]) })] : []),
    ...(loot ? [t("obstacle.loot", { loot: amountsText(story, loot) })] : []),
    ...(captive
      ? [
          freed
            ? t("obstacle.captive", { unit: unitName(story, freed), percent: captive.health })
            : t("obstacle.captiveAny", { percent: captive.health }),
        ]
      : []),
    ...(fires ? [t("obstacle.fires", { attack: fires.attack, hexes: fires.reach })] : []),
    ...(rallies ? [t("obstacle.rallies", { percent: rallies })] : []),
    ...(soothes ? [t("obstacle.soothes", { amount: soothes })] : []),
    ...(booms
      ? [t(booms.pulls ? "obstacle.pulls" : "obstacle.booms", { radius: booms.radius, hexes: booms.force })]
      : []),
    ...(burns ? [t("obstacle.burns", { ...burns })] : []),
    ...(breaks ? [t("obstacle.breaks")] : []),
    ...(yields ? [t("obstacle.yields", { blows: blowsLeft(story, id) })] : []),
    ...(carried ? [t("obstacle.carried")] : []),
    ...(bounces ? [t("obstacle.bounces", { hexes: bounces })] : []),
    ...(topples ? [t("obstacle.topples", { hexes: topples.reach, attack: topples.attack })] : []),
    ...(spins ? [t("obstacle.spins")] : []),
    ...(shines ? [t("obstacle.shines", { harm: shines.harm })] : []),
    ...(mirrors ? [t("obstacle.mirrors")] : []),
    ...(sands ? [t("obstacle.sands")] : []),
    ...(fuse
      ? [
          t(fuse.lights ? "obstacle.fuse" : "obstacle.fuseLit", {
            attack: blast?.attack ?? 0,
            radius: blast?.radius ?? 0,
          }),
        ]
      : []),
    ...(swaps ? [t("obstacle.swaps", { hexes: swaps })] : []),
    ...(pricks ? [t("obstacle.pricks", { harm: pricks.harm })] : []),
    ...(serves ? [t("obstacle.serves", { hexes: serves.radius, percent: serves.rallies })] : []),
    ...(serves?.side ? [t(`obstacle.serves.${serves.side}`)] : []),
    ...(rides ? [t("obstacle.rides", { attack: rides.attack + rides.gains, gains: rides.gains })] : []),
    ...(swarms ? [t("obstacle.swarms", { harm: swarms })] : []),
    ...(holds ? [t("obstacle.holds")] : []),
    ...(tethers ? [t("obstacle.tethers")] : []),
    ...(crash ? [t("obstacle.crash", { harm: crash })] : []),
  ];
  return known.length > 0 ? known : [t("obstacle.blocks")];
}
