// Two squads become one: they run into each other, light swirls around them, and out of it comes somebody larger. Only to look at; the
// decision is made already, and any tap ends it.
import { el } from "../el.ts";

/** As long as the animations in the style sheet take together. */
const LASTS = 3200;

export function fusion(
  parents: readonly HTMLCanvasElement[],
  child: HTMLCanvasElement,
  name: string,
): HTMLElement {
  const [left, right] = parents;
  const element = el(
    "div",
    { class: "fusion", attrs: { "aria-hidden": "true" } },
    el("span", { class: "fusion-rays" }),
    el("span", { class: "fusion-swirl" }),
    ...(left ? [el("span", { class: "fusion-left" }, left)] : []),
    ...(right ? [el("span", { class: "fusion-right" }, right)] : []),
    el("span", { class: "fusion-child" }, child),
    el("strong", { class: "fusion-name" }, name),
  );
  const closed = new AbortController();
  const end = () => {
    closed.abort();
    element.remove();
  };
  const over = setTimeout(end, LASTS);
  closed.signal.addEventListener("abort", () => clearTimeout(over));
  for (const event of ["pointerdown", "keydown"])
    window.addEventListener(event, end, { signal: closed.signal, capture: true });
  return element;
}
