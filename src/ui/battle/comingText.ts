// What the end of this round brings: said while there is still time to leave, and louder to whoever stands there.
import { rageOf, ringAt } from "../../core/battle/closing.ts";
import { breathAt, lightSleepers } from "../../core/battle/doze.ts";
import { blownUpAt } from "../../core/battle/fuse.ts";
import { omensOf } from "../../core/battle/omen.ts";
import { turningAt } from "../../core/battle/rhythm.ts";
import { plantsIn } from "../../core/battle/snap.ts";
import { growingAt } from "../../core/battle/spreading.ts";
import type { BattleState, Squad } from "../../core/battle/state.ts";
import { strikesAt } from "../../core/battle/strikes.ts";
import { distance, sameHex } from "../../core/hex.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { StoryPack } from "../../story/types.ts";
import { el } from "../el.ts";
import { isStruck } from "./groundText.ts";
import type { Told } from "./hexText.ts";
import { fullName } from "./names.ts";

export const comingText = (story: Told, battle: BattleState, active: Squad | undefined): HTMLElement[] => [
  ...closingText(story, battle),
  ...strikesText(battle, active),
  ...bombsText(story, battle, active),
  ...sleepersText(story, battle, active),
  ...plantsText(story, battle, active),
  ...omensText(story, battle, active),
  ...turningText(story, battle, active),
  ...growingText(story, battle, active),
];

/** Said a round before, while there is still time to leave. */
function closingText(story: StoryPack, battle: BattleState): HTMLElement[] {
  const round = battle.round + 1;
  const rage = rageOf(battle, battle.round);
  const terrain = battle.closing ? storyText(story.texts, `terrain.${battle.closing.to}`) : "";
  return [
    ...(ringAt(story, battle, round).length > 0 ? [t("battle.closing", { round, terrain })] : []),
    ...(rage > 0 ? [t("battle.rage", { percent: rage })] : []),
  ].map((text) => el("p", {}, el("strong", {}, text)));
}

/** Said for everybody in a line, and louder to whoever stands there. */
function strikesText(battle: BattleState, active: Squad | undefined): HTMLElement[] {
  const { strikes, round } = battle;
  if (!strikes || strikesAt(battle, round).length === 0) return [];
  const { harm } = strikes;
  return active && isStruck(battle, active.hex)
    ? [el("p", {}, el("strong", {}, t("battle.struck", { harm })))]
    : [el("p", { class: "muted" }, t("battle.strikes", { harm }))];
}

/** Who has taken aim: as long as the leader stands, and louder to whoever stands there. */
function omensText(story: Told, battle: BattleState, active: Squad | undefined): HTMLElement[] {
  return omensOf(story, battle).map(({ squad, omen, hexes }) => {
    const values = { squad: fullName(story, squad), attack: omen.attack };
    return active && active.id !== squad.id && hexes.some((hex) => sameHex(hex, active.hex))
      ? el("p", {}, el("strong", {}, t("battle.omenHere", values)))
      : el("p", { class: "muted" }, t("battle.omen", values));
  });
}

/** One line for all bombs that burn. */
function bombsText(story: Told, battle: BattleState, active: Squad | undefined): HTMLElement[] {
  const blown = blownUpAt(story, battle);
  if (blown.length === 0) return [];
  return active && blown.some((hex) => sameHex(hex, active.hex))
    ? [el("p", {}, el("strong", {}, t("battle.bombHere")))]
    : [el("p", { class: "muted" }, t("battle.bombs"))];
}

/** Nobody can know when it wakes up, but everybody whose blow would do it. */
function sleepersText(story: Told, battle: BattleState, active: Squad | undefined): HTMLElement[] {
  const [first] = lightSleepers(story, battle);
  if (!first) return [];
  const values = { obstacle: storyText(story.texts, `obstacle.${first.obstacle}`), hexes: first.radius };
  return active && breathAt(story, battle).some((hex) => sameHex(hex, active.hex))
    ? [el("p", {}, el("strong", {}, t("battle.sleeperHere", values)))]
    : [el("p", { class: "muted" }, t("battle.sleeper", values))];
}

/** Only for whoever would be bitten: the board shows the others where not to stand. */
function plantsText(story: Told, battle: BattleState, active: Squad | undefined): HTMLElement[] {
  const near = plantsIn(story, battle).soon.find(({ hex }) => active && distance(hex, active.hex) === 1);
  if (!near) return [];
  const obstacle = storyText(story.texts, `obstacle.${near.obstacle}`);
  return [el("p", {}, el("strong", {}, t("battle.plantHere", { obstacle, harm: near.harm })))];
}

/** The same for ground that is about to change. */
function turningText(story: Told, battle: BattleState, active: Squad | undefined): HTMLElement[] {
  const turning = turningAt(story, battle, battle.round);
  const harm = turning[0]?.harm;
  if (harm === undefined) return [];
  return active && turning.some(({ hex }) => sameHex(hex, active.hex))
    ? [el("p", {}, el("strong", {}, t("battle.turned", { harm })))]
    : [el("p", { class: "muted" }, t("battle.turns", { harm }))];
}

/** And for what is about to grow there. */
function growingText(story: Told, battle: BattleState, active: Squad | undefined): HTMLElement[] {
  const growing = growingAt(story, battle, battle.round);
  const harm = growing[0]?.harm;
  if (harm === undefined) return [];
  return active && growing.some(({ hex }) => sameHex(hex, active.hex))
    ? [el("p", {}, el("strong", {}, t("battle.overgrown", { harm })))]
    : [el("p", { class: "muted" }, t("battle.grows", { harm }))];
}
