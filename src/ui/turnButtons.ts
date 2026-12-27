// Turns map or battlefield, to look behind high ground. A sibling of the board area, not a child: keys pressed there
// belong to the board.
import { t } from "../i18n/i18n.ts";
import { button } from "./button.ts";
import { el } from "./el.ts";
import { withKey } from "./keys.ts";

/** 1: one step clockwise, -1: one step back. */
export type Turn = 1 | -1;

/** `onAbove`: null where the board cannot be seen from above. */
export function turnButtons(
  onTurn: (by: Turn) => void,
  above = false,
  onAbove: ((above: boolean) => void) | null = null,
): HTMLElement {
  const top = withKey(
    button("⬡", () => {
      const now = top.getAttribute("aria-pressed") !== "true";
      top.setAttribute("aria-pressed", String(now));
      onAbove?.(now);
    }),
    "V",
  );
  top.setAttribute("aria-pressed", String(above));
  top.setAttribute("aria-label", t("map.above"));
  top.title = t("map.above");
  const turning = (by: Turn, sign: string, name: string) =>
    el(
      "button",
      {
        class: "button",
        attrs: { type: "button", "aria-label": name, title: name },
        on: { click: () => onTurn(by) },
      },
      sign,
    );
  return el(
    "div",
    { class: "turn-buttons" },
    turning(-1, "↺", t("map.turnLeft")),
    turning(1, "↻", t("map.turnRight")),
    ...(onAbove ? [top] : []),
  );
}
