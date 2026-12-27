// Asks for donations: a plain link, nothing of the payment service is loaded, and donating unlocks nothing.
import { t } from "../i18n/i18n.ts";
import { button } from "./button.ts";
import { el } from "./el.ts";

const donateLink = (href: string, onFollow = () => {}): HTMLElement =>
  el(
    "a",
    {
      class: "button",
      attrs: { href, target: "_blank", rel: "noopener noreferrer" },
      on: { click: onFollow },
    },
    t("donate.paypal"),
  );

export const donateBox = (href: string): HTMLElement =>
  el(
    "section",
    { class: "donate" },
    el("h2", {}, t("donate.title")),
    el("p", {}, t("donate.text")),
    donateLink(href),
    el("p", { class: "muted" }, t("donate.note")),
  );

/** One quiet line at a good moment. `onAnswer`: they followed the link or do not want to. */
export function donateHint(href: string, onAnswer: () => void): HTMLElement {
  const element = el(
    "aside",
    { class: "donate", attrs: { "aria-label": t("donate.title") } },
    el("p", {}, t("donate.hint")),
    el(
      "div",
      { class: "donate-actions" },
      donateLink(href, onAnswer),
      button(t("donate.close"), () => {
        onAnswer();
        element.remove();
      }),
    ),
  );
  return element;
}
