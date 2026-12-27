// Where the file of a battle is opened. What is in it was checked before anything of it gets here.
import type { RecordingError } from "../core/battleFile.ts";
import type { FactionId } from "../core/state.ts";
import { storyText, t } from "../i18n/i18n.ts";
import type { StoryPack } from "../story/types.ts";
import { button } from "./button.ts";
import { el } from "./el.ts";
import { storyHash, watchHash } from "./route.ts";

export const watchLink = (story: StoryPack): HTMLElement =>
  el("a", { class: "button", attrs: { href: watchHash(story.id) } }, t("watch.title"));

export function watchScreen(
  story: StoryPack,
  {
    notice,
    last,
  }: {
    readonly notice: RecordingError | null;
    /** The battle opened before, null if there was none. */
    readonly last: {
      readonly attacker: FactionId;
      readonly defender: FactionId;
      readonly rounds: number;
    } | null;
  },
  { onFile, onAgain }: { readonly onFile: (file: File) => void; readonly onAgain: () => void },
): HTMLElement {
  const file = el("input", {
    class: "visually-hidden",
    attrs: { type: "file", accept: ".json,application/json", id: "recording" },
    on: {
      change: () => {
        const [chosen] = file.files ?? [];
        if (chosen) onFile(chosen);
      },
    },
  });
  const named = (faction: FactionId) => storyText(story.texts, `faction.${faction}`);
  return el(
    "div",
    { class: "setup-screen" },
    el(
      "header",
      { class: "setup-header" },
      el("a", { class: "button", attrs: { href: storyHash(story.id) } }, t("practice.leave")),
      el("h1", {}, t("watch.title")),
      file,
      el("label", { class: "button primary", attrs: { for: "recording" } }, t("watch.open")),
    ),
    el("p", { attrs: { role: "status" } }, notice ? el("strong", {}, t(`watch.error.${notice}`)) : ""),
    el("p", {}, t("watch.intro")),
    el("p", { class: "muted" }, t("watch.how")),
    ...(last
      ? [
          el(
            "div",
            { class: "lesson" },
            el(
              "p",
              {},
              t("watch.last", {
                attacker: named(last.attacker),
                defender: named(last.defender),
                rounds: last.rounds,
              }),
            ),
            button(t("watch.again"), onAgain),
          ),
        ]
      : []),
  );
}
