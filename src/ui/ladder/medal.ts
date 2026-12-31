// The medal of a badge: one drawing for each kind of goal, so every story has them without artwork of its own. The metal
// changes the outline as well, and what is not won yet has neither metal nor ribbon: nothing depends on colour alone.
import type { CampaignBadgeDef } from "../../story/campaign.ts";
import type { BadgeDef } from "../../story/types.ts";

type Grade = NonNullable<BadgeDef["grade"]>;
type Shown = Pick<BadgeDef | CampaignBadgeDef, "goal" | "grade">;
type Attrs = Readonly<Record<string, string | number>>;

/** Bronze, silver, gold: from the light at the top to the shadow at the bottom, and what is engraved. */
const METALS: Readonly<Record<Grade, readonly [string, string, string, string]>> = {
  1: ["#f2bd8f", "#c07b48", "#7d4522", "#4a2510"],
  2: ["#ffffff", "#b9c4d2", "#717f92", "#333e4d"],
  3: ["#fff1b0", "#ecb73a", "#a86c10", "#5e3805"],
};
const RIBBONS: Readonly<Record<Grade, string>> = { 1: "#3f7d5b", 2: "#3b6fb5", 3: "#b5353f" };

// Around the middle of the disc, about 11 to each side
const SIGNS: Readonly<Record<Shown["goal"]["of"], string>> = {
  // Over the edge
  chasm: "M-12-3h7l-2 5 2 4-2 5h-5zM12-3H5l2 5-2 4 2 5h5zM-2-12h4v9h4L0 4l-6-7h4z",
  blast: "M0-13l3 7 7-4-3 7 7 3-7 3 3 7-7-4-3 7-3-7-7 4 3-7-7-3 7-3-3-7 7 4z",
  lever: "M-10 6h20v5h-20zM-3 5L4-6l3 2L1 5zM7-12a4 4 0 1 1 0 8 4 4 0 0 1 0-8z",
  // A flame with a hollow
  ground:
    "M1-13c1 6 8 8 8 15a9 9 0 0 1-18 1c0-4 2-6 4-9 0 3 1 4 3 4 1-4-1-7 3-11zM0 2c-2 3-4 4-4 6a4 4 0 0 0 8 0c0-2-2-3-4-6z",
  // Three swords would be too small: one, upright
  routed: "M0-14l3 4v13h5v3H3v4h1v3h-8v-3h1V6h-5V3h5v-13z",
  // A shield with a hole, a hammer, a star of whoever has merged
  warded: "M0-13q5 3 11 3 0 14-11 23-11-9-11-23 6 0 11-3zM0-7q-3 2-6 2 1 7 6 12 5-5 6-12-3 0-6-2z",
  blow: "M-10-11H8l3 4-3 4H2v15h-5V-3h-7z",
  tier: "M0-14L4-4l10 4L4 4 0 14-4 4-14 0-4-4z",
  leader: "M-11-7l6 6 5-10 5 10 6-6-2 13h-18zM-9 8H9v3H-9z",
  circle:
    "M0-12a12 12 0 1 1 0 24 12 12 0 0 1 0-24zM0-8a8 8 0 1 0 0 16A8 8 0 0 0 0-8zM0-4a4 4 0 1 1 0 8 4 4 0 0 1 0-8z",
  unhurt: "M0 11C-7 5-12 1-12-4a6 6 0 0 1 12-3A6 6 0 0 1 12-4C12 1 7 5 0 11z",
  fast: "M3-14L-9 2h7l-3 12L9-3H2z",
  // Many from above, one shield below
  outnumbered: "M-11-11h6l-3 6zM-3-13h6l-3 6zM5-11h6l-3 6zM-8-2q8 0 8-2 0 2 8 2 0 10-8 15-8-5-8-15z",
  finish:
    "M-7-12H7v2h5q0 8-6 9-2 4-4 5v3h4v4h-12v-4h4V4q-2-1-4-5-6-1-6-9h5zM-9-7q0 3 2 4v-4zM9-7H7v4q2-1 2-4z",
  // An open book, a sealed page, a mountain with a flag, two houses
  act: "M-1-8q-5-4-12-3V9q7-1 12 3zM1-8q5-4 12-3V9Q6 8 1 12z",
  ending:
    "M-9-13H9V4H5a5 5 0 0 0-9 0h-5zM-6-9v2H6v-2zM-6-4v2H6v-2zM.5 3a4 4 0 0 1 3 7l1 4-4-2-4 2 1-4a4 4 0 0 1 3-7z",
  level: "M-14 11L-4-4l4 5 3-4 11 14zM2-14h1l7 3-7 3v5H2z",
  settlements: "M-13 11V-1l5-6 5 6v12h-3V5h-4v6zM-1 11V-5l7-8 7 8v16H9V3H4v8z",
};

const svg = (name: string, attrs: Attrs, ...children: readonly (Node | string)[]): SVGElement => {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
  element.append(...children);
  return element;
};

/** A star with many short points, or scallops if they are round. */
function edge(points: number, outer: number, inner: number, round: boolean): string {
  const at = (index: number, radius: number) => {
    const angle = (Math.PI * index) / points - Math.PI / 2;
    return `${(radius * Math.cos(angle)).toFixed(1)} ${(radius * Math.sin(angle)).toFixed(1)}`;
  };
  const steps = Array.from({ length: points }, (_, index) => {
    const [tip, valley] = [at(2 * index, outer), at(2 * index + 1, inner)];
    return round ? `Q${tip} ${valley}` : `L${tip}L${valley}`;
  });
  return `M${at(-1, inner)}${steps.join("")}Z`;
}

const EDGES: Readonly<Record<Grade, string>> = {
  1: "M0-25a25 25 0 1 1 0 50 25 25 0 0 1 0-50z",
  2: edge(12, 30, 23.5, true),
  3: edge(16, 28, 23, false),
};

/** Ids are valid in the whole page, and a colour from a medal that is hidden would be missing in all others. */
let made = 0;

const shade = (id: string, colours: readonly string[]) =>
  svg(
    "linearGradient",
    { id, x1: 0, y1: 0, x2: 0.4, y2: 1 },
    ...colours.map((colour, index) =>
      svg("stop", { offset: index / (colours.length - 1), "stop-color": colour }),
    ),
  );

/** Only to look at: whoever shows it says in words what it is. */
export function medal({ goal, grade = 1 }: Shown, has: boolean): SVGElement {
  const sign = { d: SIGNS[goal.of], "fill-rule": "evenodd" };
  const count = "count" in goal && goal.count > 1 ? goal.count : null;
  const frame = { viewBox: "-32 -31 64 72", class: has ? "medal has" : "medal", "aria-hidden": "true" };
  if (!has) {
    return svg(
      "svg",
      frame,
      svg("path", { d: EDGES[grade], class: "medal-place" }),
      svg("path", { ...sign, class: "medal-sign" }),
    );
  }
  const [light, middle, dark, deep] = METALS[grade];
  const [rim, disc] = [`medal-${++made}`, `medal-${++made}`];
  const ribbon = { fill: RIBBONS[grade], stroke: "#0005" };
  return svg(
    "svg",
    frame,
    svg("defs", {}, shade(rim, [light, middle, dark]), shade(disc, [dark, middle, light])),
    svg("path", { d: "M-19 12L-23 38l8-4 6 6 5-22z", ...ribbon }),
    svg("path", { d: "M19 12l4 26-8-4-6 6-5-22z", ...ribbon }),
    svg("path", { d: EDGES[grade], fill: `url(#${rim})`, stroke: deep, "stroke-width": 1 }),
    svg("circle", { r: 20, fill: `url(#${disc})`, stroke: deep, "stroke-width": 0.75 }),
    svg("circle", { r: 18, fill: middle }),
    // The light on the lower edge makes it look engraved
    svg("path", { ...sign, fill: light, transform: "translate(.7 1)" }),
    svg("path", { ...sign, fill: deep }),
    ...(count === null
      ? []
      : [
          svg("rect", { x: -9, y: 20, width: 18, height: 14, rx: 7, fill: deep, stroke: light }),
          svg("text", { y: 31, class: "medal-count", fill: light }, `×${count}`),
        ]),
  );
}
