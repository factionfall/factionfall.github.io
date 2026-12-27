// What the last battle of a ladder has brought, and what comes after the last one of all.
import { type LadderReport, type LadderState, risesOf } from "../../core/ladder.ts";
import { lawOf } from "../../core/ladderChance.ts";
import { t } from "../../i18n/i18n.ts";
import type { LadderDef, StoryPack } from "../../story/types.ts";
import { button } from "../button.ts";
import { el } from "../el.ts";
import { amountsText } from "../world/worldEventText.ts";
import { lawText } from "./placeInfo.ts";
import { calledText } from "./unitCards.ts";

/** Everything is won: on with the same army, where there is something to go on to. */
export function finished(
  story: StoryPack,
  def: LadderDef,
  state: LadderState,
  { onGoOn, recommend }: { readonly onGoOn: () => void; readonly recommend: () => HTMLElement },
): HTMLElement[] {
  if (!def.division) return [el("p", {}, t("ladder.finishedInfo")), recommend()];
  const { division = 0 } = state;
  const law = lawOf(def, { ...state, division: division + 1 });
  const next = { number: division + 1 };
  return [
    el("p", {}, t(division > 0 ? "ladder.divisionWon" : "ladder.divisionOpen", next)),
    ...(law ? [el("p", {}, el("strong", {}, lawText(story, law.id)))] : []),
    button(t("ladder.goOn", next), onGoOn, "primary"),
    recommend(),
  ];
}

function wagerText(story: StoryPack, def: LadderDef, wager: LadderReport["wager"]): string[] {
  const staked = def.wagers?.goals.find(({ id }) => id === wager?.id);
  if (!wager || !staked) return [];
  return [wager.won ? t("wager.won", { prize: amountsText(story, staked.prize, true) }) : t("wager.lost")];
}

/** Those who stand out. Nothing where everybody has learned the same. */
function learnedText(squads: readonly { readonly name: string; readonly learned: number }[]): string[] {
  const least = Math.min(...squads.map(({ learned }) => learned));
  const first = squads.filter(({ learned }) => learned > least).toSorted((a, b) => b.learned - a.learned);
  if (first.length === 0) return [];
  const list = first.slice(0, 3).map(({ name, learned }) => `${name} +${learned}`);
  return [t("ladder.learned", { list: list.join(" · ") })];
}

export function reportOf(
  story: StoryPack,
  def: LadderDef,
  { won, earned, found, best, squads, wager }: LadderReport,
  state: LadderState,
): HTMLElement {
  // Not those that have risen since
  const waits = (id: string) =>
    state.squads.some((squad) => squad.id === id && risesOf(story, squad).length > 0);
  const levelsText = (up: LadderReport["squads"]) => {
    const list = up.flatMap(({ id, unit }) => {
      const level = state.squads.find((squad) => squad.id === id)?.level;
      return level ? [t("ladder.levelOf", { name: called(id, unit), level })] : [];
    });
    return list.length > 0 ? [t("ladder.levelUp", { list: list.join(" · ") })] : [];
  };
  // By now it may have left, or have another rank
  const called = (id: string, unit: string) => {
    const name = state.squads.find((squad) => squad.id === id)?.name;
    return calledText(story, def, state, { unit, ...(name !== undefined && { name }) });
  };
  const hero = best && squads.find(({ id }) => id === best.id);
  const lines = [
    amountsText(story, earned, true),
    ...(found ? [t("ladder.found", { loot: amountsText(story, found, true) })] : []),
    ...wagerText(story, def, wager),
    ...(hero ? [t("ladder.best", { ...best, name: called(hero.id, hero.unit) })] : []),
    ...(hero && best.leaders > 0 ? [t("ladder.bestLeader", { name: called(hero.id, hero.unit) })] : []),
    ...learnedText(squads.map((one) => ({ ...one, name: called(one.id, one.unit) }))),
    ...squads.flatMap(({ id, unit, ready }) =>
      ready && waits(id) ? [t("ladder.canRise", { unit: called(id, unit) })] : [],
    ),
    ...levelsText(squads.filter(({ id, ready }) => ready && !waits(id))),
  ].filter(Boolean);
  return el(
    "div",
    { class: "lesson", attrs: { role: "status" } },
    el("p", {}, t(won ? "ladder.won" : "ladder.lost")),
    ...lines.map((text) => el("p", {}, el("strong", {}, text))),
  );
}
