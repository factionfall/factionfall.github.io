// A button that passes the game on to friends. Only in calm places, and it never asks by itself.
import { t } from "../i18n/i18n.ts";
import { button } from "./button.ts";
import { el } from "./el.ts";

/** The same as `PassedOn` in platform/passOn.ts, which ui does not know. */
type Outcome = "shared" | "dismissed" | "copied" | "failed";

/** `onRecommend`: may answer with the link itself if it was not known before and has to be copied by hand. */
export function recommendRow(
  link: string,
  onRecommend: () => Promise<Outcome | URL>,
  label = t("recommend.button"),
): HTMLElement {
  // Empty at first: a live region announces only what appears in it later
  const answer = el("span", { attrs: { role: "status" } });
  const press = async () => {
    answer.replaceChildren();
    const outcome = await onRecommend();
    if (outcome === "copied") answer.replaceChildren(t("recommend.copied"));
    const known = outcome instanceof URL ? outcome.href : outcome === "failed" ? link : null;
    if (known !== null)
      answer.replaceChildren(t("recommend.byHand"), " ", el("strong", { class: "link-text" }, known));
  };
  return el(
    "div",
    { class: "recommend" },
    button(label, () => void press()),
    answer,
  );
}
