// Small drawings for the map of an act: what stands somewhere, what can be done there, and how many steps an army has left.
import { type Band, halvesOf } from "../../../core/realm/state.ts";
import { el } from "../../el.ts";

/** What stands somewhere, around the middle of 48 × 48. */
const SIGNS = {
  town: "M-18 16V-6l6-6 6 6v-10l6-7 6 7v10l6-6 6 6v22H4V6h-8v10z",
  village: "M-16 16V0L-6-10 4 0v16zM6 16V4h-1l6-7 7 7v12z",
  mine: "M-18 16L-4-10 0-4l5-9 13 29H7V8a7 7 0 0 0-14 0v8z",
  sawmill:
    "M0-14l3 5 6-2 1 6 6 2-3 5 5 4-5 4 3 5H-16l3-5-5-4 5-4-3-5 6-2 1-6 6 2zM0-2a6 6 0 1 0 0 12A6 6 0 0 0 0-2z",
  store: "M-15-8h30v7h-12v5h-6v-5h-12zM-15 2h9v5H6V2h9v13h-30z",
  camp: "M-3-14L0-19 3-14 19 16H7L0 0-7 16H-19z",
  build: "M-18-14h24l10 8-5 6-7-5h-4v23h-9V-5h-9z",
  hire: "M-5-16a8 8 0 1 1 0 16 8 8 0 1 1 0-16zM-20 18c0-11 6-15 15-15S10 7 10 18zM10-12h4v-5h5v5h4v5h-4v5h-5v-5h-4z",
  train: "M-17 2L0-15 17 2v9L0-6l-17 17z",
} as const;

export const svg = (name: string, attrs: Readonly<Record<string, string | number>>): SVGElement => {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, `${value}`);
  return element;
};

export function sign(kind: keyof typeof SIGNS): SVGElement {
  const element = svg("svg", { viewBox: "-24 -24 48 48", "aria-hidden": "true" });
  element.append(svg("path", { d: SIGNS[kind], "fill-rule": "evenodd" }));
  return element;
}

/** One for each step of a round: still to go, half, or used up. The number stands beside it or in the name of whatever carries it. */
export function pips(band: Band, march: number): HTMLElement {
  const steps = Array.from({ length: march }, (_, index) => {
    const pip = el("i");
    pip.style.setProperty("--full", `${50 * Math.min(2, Math.max(0, halvesOf(band) - 2 * index))}%`);
    return pip;
  });
  return el("span", { class: "pips", attrs: { "aria-hidden": "true" } }, ...steps);
}
