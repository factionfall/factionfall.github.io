// On the title screen: the way to games over the network. On a server into them, everywhere else to the server itself.
import { t } from "../i18n/i18n.ts";
import { el } from "./el.ts";

export const playBox = (href: string) => {
  const turns = el("p", { attrs: { role: "status" } });
  const element = el(
    "section",
    { class: "network lesson" },
    el("h2", {}, t("online.title")),
    el("p", {}, t("network.play")),
    turns,
    el("a", { class: "button primary", attrs: { href } }, t("online.title")),
  );
  return {
    element,
    showTurns(count: number) {
      if (count > 0) turns.replaceChildren(el("strong", {}, t("network.turns", { count })));
    },
  };
};

export type Downloads = Readonly<Record<"mac" | "windows" | "linux" | "guide", string>>;

export const serverBox = ({ guide, ...systems }: Downloads): HTMLElement =>
  el(
    "section",
    { class: "network" },
    el("h2", {}, t("network.title")),
    el("p", {}, t("network.text")),
    el(
      "div",
      { class: "network-links" },
      ...(["mac", "windows", "linux"] as const).map((system) =>
        el(
          "a",
          { class: "button", attrs: { href: systems[system], rel: "noopener" } },
          t(`network.${system}`),
        ),
      ),
      el(
        "a",
        { class: "button", attrs: { href: guide, target: "_blank", rel: "noopener noreferrer" } },
        t("network.guide"),
      ),
    ),
  );
