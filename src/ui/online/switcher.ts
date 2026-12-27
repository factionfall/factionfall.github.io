// Next to the menu of a battle over the network: leads on to another game where somebody waits for the player.
import { t } from "../../i18n/i18n.ts";
import { el } from "../el.ts";

export type Switcher = {
  readonly element: HTMLElement;
  readonly update: (state: {
    /** The next game where it is the player's turn, null if there is none. */
    readonly next: { readonly href: string; readonly foe: string } | null;
    /** How many there are. */
    readonly count: number;
    readonly offline: boolean;
  }) => void;
};

export function switcher(): Switcher {
  const link = el("a", { class: "button" });
  const gone = el("span", { class: "online-gone" }, t("online.offline"));
  const element = el("div", { class: "online-switcher", attrs: { role: "status" } });
  return {
    element,
    update({ next, count, offline }) {
      if (next) {
        const text = t("online.next", { name: next.foe, count });
        if (link.textContent !== text) link.textContent = text;
        link.href = next.href;
      }
      const parts = [...(offline ? [gone] : []), ...(next ? [link] : [])];
      // Only when something changes: a live region reads out what is put in anew
      if (parts.length !== element.childElementCount || parts.some((part) => !part.isConnected))
        element.replaceChildren(...parts);
    },
  };
}
