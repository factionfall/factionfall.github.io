// What the obstacles beside the squad whose turn it is are good for: said without being asked, or nobody would find out in time.
import { captiveFor } from "../../core/battle/captive.ts";
import type { BattleState, Squad } from "../../core/battle/state.ts";
import { hexKey, neighbours } from "../../core/hex.ts";
import { obstacleDef } from "../../core/rules.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { StoryPack } from "../../story/types.ts";
import { el } from "../el.ts";
import { amountsText } from "../world/worldEventText.ts";
import { unitName } from "./names.ts";

/** What it could open or free now and what that is good for, and what the own side has taken so far. */
export function besideText(story: StoryPack, battle: BattleState, active: Squad | undefined): HTMLElement[] {
  if (!active) return [];
  const beside = neighbours(active.hex).flatMap((hex) => {
    const id = battle.obstacles[hexKey(hex)];
    const loot = id ? obstacleDef(story, id).loot : undefined;
    return id && loot ? [{ id, loot }] : [];
  });
  const captives = neighbours(active.hex).flatMap((hex) => {
    const id = battle.obstacles[hexKey(hex)];
    const captive = id ? obstacleDef(story, id).captive : undefined;
    const unit = captive && captiveFor(battle, active.side, captive);
    return id && captive && unit ? [{ id, unit, percent: captive.health }] : [];
  });
  const engines = neighbours(active.hex).flatMap((hex) => {
    const id = battle.obstacles[hexKey(hex)];
    const fires = id ? obstacleDef(story, id).fires : undefined;
    return id && fires ? [{ id, hexes: fires.reach }] : [];
  });
  const gongs = neighbours(active.hex).flatMap((hex) => {
    const id = battle.obstacles[hexKey(hex)];
    const booms = id ? obstacleDef(story, id).booms : undefined;
    return id && booms
      ? [
          {
            id,
            key: booms.pulls ? "battle.pull" : "battle.boom",
            radius: booms.radius,
            hexes: booms.force,
          } as const,
        ]
      : [];
  });
  const columns = neighbours(active.hex).flatMap((hex) => {
    const id = battle.obstacles[hexKey(hex)];
    const topples = id ? obstacleDef(story, id).topples : undefined;
    return id && topples ? [{ id, hexes: topples.reach }] : [];
  });
  const dams = neighbours(active.hex).flatMap((hex) => {
    const id = battle.obstacles[hexKey(hex)];
    return id && obstacleDef(story, id).holds ? [id] : [];
  });
  const tables = neighbours(active.hex).flatMap((hex) => {
    const id = battle.obstacles[hexKey(hex)];
    return id && obstacleDef(story, id).spins ? [id] : [];
  });
  const carts = neighbours(active.hex).flatMap((hex) => {
    const id = battle.obstacles[hexKey(hex)];
    return id && obstacleDef(story, id).rides ? [id] : [];
  });
  const hives = neighbours(active.hex).flatMap((hex) => {
    const id = battle.obstacles[hexKey(hex)];
    return id && obstacleDef(story, id).swarms ? [id] : [];
  });
  const taken = amountsText(story, battle.spoils[active.side]);
  return [
    ...captives.slice(0, 1).map(({ id, unit, percent }) => {
      const names = { obstacle: storyText(story.texts, `obstacle.${id}`), unit: unitName(story, unit) };
      return el("p", {}, el("strong", {}, t("battle.captive", { ...names, percent })));
    }),
    ...engines.slice(0, 1).map(({ id, hexes }) => {
      const obstacle = storyText(story.texts, `obstacle.${id}`);
      return el("p", {}, el("strong", {}, t("battle.engine", { obstacle, hexes })));
    }),
    ...gongs.slice(0, 1).map(({ id, key, ...values }) => {
      const obstacle = storyText(story.texts, `obstacle.${id}`);
      return el("p", {}, el("strong", {}, t(key, { obstacle, ...values })));
    }),
    ...columns.slice(0, 1).map(({ id, hexes }) => {
      const obstacle = storyText(story.texts, `obstacle.${id}`);
      return el("p", {}, el("strong", {}, t("battle.column", { obstacle, hexes })));
    }),
    ...dams.slice(0, 1).map((id) => {
      const obstacle = storyText(story.texts, `obstacle.${id}`);
      return el("p", {}, el("strong", {}, t("battle.holds", { obstacle })));
    }),
    ...tables.slice(0, 1).map((id) => {
      const obstacle = storyText(story.texts, `obstacle.${id}`);
      return el("p", {}, el("strong", {}, t("battle.spin", { obstacle })));
    }),
    ...carts.slice(0, 1).map((id) => {
      const obstacle = storyText(story.texts, `obstacle.${id}`);
      return el("p", {}, el("strong", {}, t("battle.ride", { obstacle })));
    }),
    ...hives.slice(0, 1).map((id) => {
      const obstacle = storyText(story.texts, `obstacle.${id}`);
      return el("p", {}, el("strong", {}, t("battle.hive", { obstacle })));
    }),
    ...beside.slice(0, 1).map(({ id, loot }) => {
      const obstacle = storyText(story.texts, `obstacle.${id}`);
      const text = t("battle.openable", { obstacle, loot: amountsText(story, loot, true) });
      return el("p", {}, el("strong", {}, text));
    }),
    ...(taken ? [el("p", {}, t("battle.spoils", { loot: taken }))] : []),
  ];
}
