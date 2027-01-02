// The crest of a faction: its sign on a medal with six corners, in its colour. The sign comes from the story.
import type { Theme } from "../story/types.ts";

const HEX = "M0-15l13 7.5v15L0 15l-13-7.5v-15z";
const INNER = "M0-12.2l10.6 6.1v12.2L0 12.2l-10.6-6.1v-12.2z";
let count = 0;

const draw = (name: string, attrs: Readonly<Record<string, string>>, ...children: readonly Node[]) => {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
  element.append(...children);
  return element;
};

/** Null: the story has no sign for this one. */
export function crest({ factions }: Theme, faction: string): SVGElement | null {
  const own = factions[faction];
  const sign = own?.crest ?? factions[own?.like ?? ""]?.crest;
  if (!own || !sign) return null;
  count++;
  const id = `crest-${count}`;
  const stop = (offset: string, colour: string) =>
    draw("stop", { offset, "stop-color": `color-mix(in srgb, ${own.colour} ${colour})` });
  return draw(
    "svg",
    { viewBox: "-16 -16 32 32", class: "crest", "aria-hidden": "true" },
    draw(
      "linearGradient",
      { id, x1: "0", y1: "0", x2: "0", y2: "1" },
      stop("0", "78%, #fff"),
      stop("1", "58%, #000"),
    ),
    // Gold around it, lighter above
    draw("path", { d: HEX, fill: "#8a5f22" }),
    draw("path", { d: HEX, fill: "#f3cf7c", transform: "translate(0 -.9) scale(.96)" }),
    draw("path", { d: INNER, fill: `url(#${id})` }),
    draw("path", {
      d: sign,
      fill: "#0006",
      "fill-rule": "evenodd",
      transform: "translate(0 1.1) scale(.86)",
    }),
    draw("path", { d: sign, fill: "#fffaf0", "fill-rule": "evenodd", transform: "scale(.86)" }),
  );
}

/** What a card takes from a faction (choiceCards.ts). */
export const crestOf = (theme: Theme, faction: string) => ({
  crest: crest(theme, faction),
  colour: theme.factions[faction]?.colour,
});
