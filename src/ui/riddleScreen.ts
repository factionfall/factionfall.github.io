// A puzzle out of an address: who fights whom, and whether it can still be trusted.
import type { PuzzleDraft } from "../core/puzzleDraft.ts";
import { t } from "../i18n/i18n.ts";
import type { StoryPack } from "../story/types.ts";
import { unitName } from "./battle/names.ts";
import { button, sureButton } from "./button.ts";
import { el } from "./el.ts";
import { puzzlesHash, riddleHash, TODAY } from "./route.ts";

/** What there is to say if it is the puzzle of the day, and not one that somebody has passed on. */
export type DailyRiddle = {
  readonly date: string;
  /** Days in a row. */
  readonly streak: number;
  readonly solved: boolean;
  readonly share: () => HTMLElement;
};

/** Beside the puzzles and the battle of the day. Nothing if the story brings none. */
export const riddleLink = (story: StoryPack): HTMLElement[] =>
  story.ladders?.[0]?.riddles?.length
    ? [el("a", { class: "button", attrs: { href: riddleHash(story.id, TODAY) } }, t("riddle.today"))]
    : [];

const frame = (
  story: StoryPack,
  title: string,
  start: readonly HTMLElement[],
  ...children: readonly HTMLElement[]
) =>
  el(
    "div",
    { class: "setup-screen" },
    el(
      "header",
      { class: "setup-header" },
      el("a", { class: "button", attrs: { href: puzzlesHash(story.id) } }, t("puzzles.back")),
      el("h1", {}, title),
      ...start,
    ),
    ...children,
  );

/** The address says nothing that this version knows. */
export const brokenRiddle = (story: StoryPack): HTMLElement =>
  frame(story, t("riddle.title"), [], el("p", { attrs: { role: "alert" } }, t("riddle.broken")));

export function riddleScreen(
  story: StoryPack,
  {
    draft: { sides },
    same,
    solved,
    overwrites,
    daily,
  }: {
    readonly draft: PuzzleDraft;
    readonly same: boolean;
    readonly solved: boolean;
    /** Something of one's own is in the bench. */
    readonly overwrites: boolean;
    readonly daily?: DailyRiddle;
  },
  on: { readonly start: () => void; readonly change: () => void },
): HTMLElement {
  const list = (side: keyof typeof sides) =>
    el(
      "p",
      {},
      el("strong", {}, `${t(`bench.${side}`)}: `),
      sides[side].squads.map(({ unit, health }) => `${unitName(story, unit)} (${health})`).join(", "),
    );
  const change = overwrites
    ? sureButton(t("riddle.change"), t("riddle.changeSure"), on.change)
    : button(t("riddle.change"), on.change);
  const streak = daily && daily.streak > 0 ? daily.streak : null;
  return frame(
    story,
    t(daily ? "riddle.today" : "riddle.title"),
    [button(t("riddle.start"), on.start, "primary")],
    ...(solved ? [el("p", { class: "solved" }, t("riddle.solved"))] : []),
    ...(daily
      ? [el("p", {}, el("strong", {}, daily.date), ` · ${t("riddle.todayInfo")}`)]
      : [el("p", {}, t("riddle.info"))]),
    ...(streak
      ? [el("p", {}, el("strong", {}, t(solved ? "riddle.streak" : "riddle.keep", { streak })))]
      : []),
    ...(same ? [] : [el("p", {}, el("strong", {}, t("riddle.changed")))]),
    list("attacker"),
    list("defender"),
    ...(daily ? [daily.share()] : []),
    el("div", {}, change),
  );
}
