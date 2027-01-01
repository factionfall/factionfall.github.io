// What the obstacles beside the squad whose turn it is are good for: said without being asked, or nobody would find out in time.
import { captiveFor } from "../../core/battle/captive.ts";
import { rescueTargets } from "../../core/battle/sink.ts";
import type { BattleState, Squad } from "../../core/battle/state.ts";
import { hexKey, neighbours } from "../../core/hex.ts";
import { obstacleDef } from "../../core/rules.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { ObstacleDef, StoryPack } from "../../story/types.ts";
import { el } from "../el.ts";
import { amountsText } from "../world/worldEventText.ts";
import { unitName } from "./names.ts";

type Line = (def: ObstacleDef, obstacle: string) => string | null;
const USES: readonly Line[] = [
  ({ fires }, obstacle) => (fires ? t("battle.engine", { obstacle, hexes: fires.reach }) : null),
  ({ booms }, obstacle) =>
    booms
      ? t(booms.pulls ? "battle.pull" : "battle.boom", { obstacle, radius: booms.radius, hexes: booms.force })
      : null,
  ({ topples }, obstacle) => (topples ? t("battle.column", { obstacle, hexes: topples.reach }) : null),
  ({ holds }, obstacle) => (holds ? t("battle.holds", { obstacle }) : null),
  ({ tethers }, obstacle) => (tethers ? t("battle.tether", { obstacle }) : null),
  ({ spins }, obstacle) => (spins ? t("battle.spin", { obstacle }) : null),
  ({ mirrors }, obstacle) => (mirrors ? t("battle.reflect", { obstacle }) : null),
  ({ sands }) => (sands ? t("battle.glass") : null),
  ({ swaps }, obstacle) => (swaps ? t("battle.swap", { obstacle }) : null),
  ({ pricks }, obstacle) => (pricks ? t("battle.prick", { obstacle, harm: pricks.harm }) : null),
  ({ serves }, obstacle) =>
    serves ? t("battle.claim", { obstacle, hexes: serves.radius, percent: serves.rallies }) : null,
  ({ hurls }, obstacle) =>
    hurls ? t("battle.hurl", { obstacle, hexes: hurls.reach, attack: hurls.attack }) : null,
  ({ punches }, obstacle) =>
    punches ? t("battle.punch", { obstacle, hexes: punches.force, attack: punches.attack }) : null,
  ({ pelts }, obstacle) => (pelts ? t("battle.pelt", { obstacle, hexes: pelts.reach }) : null),
  ({ spills }, obstacle) => (spills ? t("battle.spill", { obstacle, hexes: spills.reach }) : null),
  ({ loops }, obstacle) =>
    loops ? t("battle.loop", { obstacle, hexes: loops.side, attack: loops.attack }) : null,
  ({ naps }, obstacle) => (naps ? t("battle.nap", { obstacle, heals: naps.heals }) : null),
  ({ reels }, obstacle) => (reels ? t("battle.reel", { obstacle, hexes: reels.reach }) : null),
  ({ spices }, obstacle) =>
    spices ? t("battle.spice", { obstacle, attacks: spices.attacks, harm: spices.harm }) : null,
  ({ spares }, obstacle) =>
    spares ? t(spares.butts ? "battle.goatCross" : "battle.goat", { obstacle }) : null,
  ({ swells }, obstacle) => (swells ? t("battle.swell", { obstacle }) : null),
  ({ fuse }, obstacle) => (fuse ? t(fuse.lights ? "battle.fuse" : "battle.fuseLit", { obstacle }) : null),
  ({ rides }, obstacle) => (rides ? t("battle.ride", { obstacle }) : null),
  ({ swarms }, obstacle) => (swarms ? t("battle.hive", { obstacle }) : null),
];

/** What it could open or free now and what that is good for, and what the own side has taken so far. */
export function besideText(story: StoryPack, battle: BattleState, active: Squad | undefined): HTMLElement[] {
  if (!active) return [];
  const { texts } = story;
  const near = neighbours(active.hex).flatMap((hex) => {
    const id = battle.obstacles[hexKey(hex)];
    return id ? [{ id, def: obstacleDef(story, id), obstacle: storyText(texts, `obstacle.${id}`) }] : [];
  });
  // One line for each kind of thing, however many of it there are
  const uses = USES.flatMap((lineOf) => {
    const lines = near.flatMap(({ def, obstacle }) => lineOf(def, obstacle) ?? []);
    return lines.slice(0, 1);
  });
  const beside = near.flatMap(({ def: { loot }, obstacle }) => (loot ? [{ loot, obstacle }] : []));
  const captives = near.flatMap(({ def: { captive }, obstacle }) => {
    const unit = captive && captiveFor(battle, active.side, captive);
    return captive && unit ? [{ obstacle, unit, percent: captive.health }] : [];
  });
  const [sinking] = rescueTargets(story, battle, active);
  const taken = amountsText(story, battle.spoils[active.side]);
  const line = (text: string) => el("p", {}, el("strong", {}, text));
  return [
    ...(sinking ? [line(t("battle.rescue", { squad: unitName(story, sinking.unit) }))] : []),
    ...captives
      .slice(0, 1)
      .map(({ unit, ...values }) => line(t("battle.captive", { ...values, unit: unitName(story, unit) }))),
    ...uses.map(line),
    ...beside
      .slice(0, 1)
      .map(({ loot, obstacle }) =>
        line(t("battle.openable", { obstacle, loot: amountsText(story, loot, true) })),
      ),
    ...(taken ? [el("p", {}, t("battle.spoils", { loot: taken }))] : []),
  ];
}
