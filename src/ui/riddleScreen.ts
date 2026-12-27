// A puzzle out of an address: who fights whom, and whether it can still be trusted.
import type { PuzzleDraft } from "../core/puzzleDraft.ts";
import { t } from "../i18n/i18n.ts";
import type { StoryPack } from "../story/types.ts";
import { unitName } from "./battle/names.ts";
import { button, sureButton } from "./button.ts";
import { el } from "./el.ts";
import { puzzlesHash } from "./route.ts";

const frame = (story: StoryPack, start: readonly HTMLElement[], ...children: readonly HTMLElement[]) =>
  el(
    "div",
    { class: "setup-screen" },
    el(
      "header",
      { class: "setup-header" },
      el("a", { class: "button", attrs: { href: puzzlesHash(story.id) } }, t("puzzles.back")),
      el("h1", {}, t("riddle.title")),
      ...start,
    ),
    ...children,
  );

/** The address says nothing that this version knows. */
export const brokenRiddle = (story: StoryPack): HTMLElement =>
  frame(story, [], el("p", { attrs: { role: "alert" } }, t("riddle.broken")));

export function riddleScreen(
  story: StoryPack,
  {
    draft: { sides },
    same,
    solved,
    overwrites,
  }: {
    readonly draft: PuzzleDraft;
    readonly same: boolean;
    readonly solved: boolean;
    /** Something of one's own is in the bench. */
    readonly overwrites: boolean;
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
  return frame(
    story,
    [button(t("riddle.start"), on.start, "primary")],
    ...(solved ? [el("p", { class: "solved" }, t("riddle.solved"))] : []),
    el("p", {}, t("riddle.info")),
    ...(same ? [] : [el("p", {}, el("strong", {}, t("riddle.changed")))]),
    list("attacker"),
    list("defender"),
    el("div", {}, change),
  );
}
