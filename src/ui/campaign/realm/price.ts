// Prices as signs and numbers: quicker to read than words, and short enough for a button.
import { storyText } from "../../../i18n/i18n.ts";
import type { Amounts, StoryPack } from "../../../story/types.ts";
import { button } from "../../button.ts";
import { el } from "../../el.ts";
import { svg } from "./realmSigns.ts";
import { priceText } from "./realmText.ts";

/** Its name, if the story has no sign for it. */
export function resourceSign({ look, texts }: StoryPack, id: string): Node {
  const { colour, path } = look.theme.resources?.[id] ?? {};
  if (!path) return document.createTextNode(`${storyText(texts, `resource.${id}`)} `);
  const element = svg("svg", { class: "resource", viewBox: "0 0 24 24", "aria-hidden": "true" });
  element.append(svg("path", { d: path, fill: `${colour}`, "fill-rule": "evenodd" }));
  return element;
}

export const priceSigns = (story: StoryPack, amounts: Amounts): HTMLElement =>
  el(
    "span",
    { class: "price" },
    ...Object.entries(amounts).map(([id, amount]) => el("span", {}, resourceSign(story, id), `${amount}`)),
  );

/** `label`: what it does, for whoever cannot see the signs. */
export function priceButton(
  story: StoryPack,
  amounts: Amounts,
  text: string,
  label: string,
  can: boolean,
  onPress: () => void,
): HTMLButtonElement {
  const element = button(text, onPress, "primary");
  if (Object.keys(amounts).length > 0) element.append(priceSigns(story, amounts));
  element.setAttribute("aria-label", [label, priceText(story, amounts)].filter(Boolean).join(": "));
  element.disabled = !can;
  return element;
}
