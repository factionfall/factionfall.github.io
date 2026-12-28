// On the title screen: copies the saved game here, or takes in one that was copied somewhere else.
import { t } from "../i18n/i18n.ts";
import { button } from "./button.ts";
import { el } from "./el.ts";
import { fold } from "./fold.ts";

export type CarryOptions = {
  /** Somebody may have an army elsewhere and look for it here: opened from the start. */
  readonly missing: boolean;
  /** The saved game as text. Null: nothing has been played here. */
  readonly link: string | null;
  /** False: the browser does not allow it. */
  readonly copy: (text: string) => Promise<boolean>;
  /** Null: the browser does not allow it. */
  readonly read: () => Promise<string | null>;
  /** False: there is no saved game in this text. */
  readonly bring: (text: string) => boolean;
};

export function carryBox({ missing, link, copy, read, bring }: CarryOptions): HTMLElement {
  // Empty at first: a live region announces only what appears in it later
  const answer = el("p", { attrs: { role: "status" } });
  const field = el("textarea", { attrs: { rows: "3", "aria-label": t("carry.pasteHere") } });
  const byHand = el("div", {}, el("p", {}, t("carry.pasteHere")), field);
  byHand.hidden = true;
  field.addEventListener("input", () => {
    if (field.value.trim() !== "") take(field.value);
  });
  const say = (text: string) => answer.replaceChildren(text);
  const take = (text: string) => {
    if (!bring(text)) say(t("carry.wrong"));
  };

  const onCopy = async (text: string) => {
    if (await copy(text)) return say(t("carry.copied"));
    answer.replaceChildren(t("carry.byHand"), " ", el("strong", { class: "link-text" }, text));
  };
  const onPaste = async () => {
    answer.replaceChildren();
    const text = await read();
    if (text !== null && text.trim() !== "") return take(text);
    byHand.hidden = false;
    field.focus();
  };

  const summary = el("summary", {}, t("carry.title"));
  const inside = [
    el("p", {}, t(missing ? "carry.fromSafari" : "carry.text")),
    el(
      "div",
      { class: "network-links" },
      ...(link === null ? [] : [button(t("carry.copy"), () => void onCopy(link))]),
      button(t("carry.paste"), () => void onPaste()),
    ),
    byHand,
    answer,
  ];
  // Opened from the start it must not scroll the page there, as a fold does
  return missing
    ? el("details", { class: "carry", attrs: { open: "" } }, summary, ...inside)
    : fold("carry", summary, ...inside);
}
