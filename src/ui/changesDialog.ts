// What is new since the installed version, before somebody updates.
import { type Language, language, t } from "../i18n/i18n.ts";
import { button } from "./button.ts";
import { el } from "./el.ts";

/** A version, newest first. In each language what it is about and its points. */
type Change = {
  readonly version: string;
  readonly date: string;
  readonly texts: Readonly<Record<Language, { readonly intro: string; readonly points: readonly string[] }>>;
};

/** Opens at once and fills as soon as the texts are there. `load`: null if that failed. */
export function changesDialog(
  installed: string,
  load: () => Promise<readonly Change[] | null>,
): HTMLDialogElement {
  const content = el("div", { attrs: { role: "status" } }, el("p", {}, t("changes.loading")));
  const dialog = el(
    "dialog",
    { class: "changes" },
    el("h2", {}, t("changes.title", { version: installed })),
    content,
    button(t("changes.close"), () => dialog.close(), "primary"),
  );
  dialog.addEventListener("close", () => dialog.remove());
  void load().then((changes) => {
    if (changes?.length) return content.replaceChildren(...changes.map(versionPart));
    content.replaceChildren(el("p", {}, t(changes ? "changes.none" : "changes.failed")));
  });
  return dialog;
}

function versionPart({ version, date, texts }: Change): HTMLElement {
  const { intro, points } = texts[language()];
  return el(
    "section",
    {},
    el("h3", {}, t("changes.version", { version }), " ", el("small", { class: "muted" }, date)),
    ...(intro ? [el("p", {}, ...marked(intro))] : []),
    el("ul", {}, ...points.map((point) => el("li", {}, ...marked(point)))),
  );
}

/** Between two double stars it is bold, as in the changelog. */
const marked = (text: string): (string | HTMLElement)[] =>
  text.split("**").map((part, index) => (index % 2 === 1 ? el("strong", {}, part) : part));
