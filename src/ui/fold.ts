// Something folded that opens below its line. At the lower edge of a phone nothing would seem to happen, so what has
// opened moves into sight.
import { el } from "./el.ts";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** `block`: "start" puts it at the top, "nearest" moves only as far as needed. */
export function reveal(element: HTMLElement, block: "start" | "nearest"): void {
  element.scrollIntoView({ block, behavior: calm() ? "auto" : "smooth" });
}

export function fold(name: string, summary: HTMLElement, ...children: readonly HTMLElement[]): HTMLElement {
  const element = el(
    "details",
    { class: name, on: { toggle: () => element.open && reveal(element, "start") } },
    summary,
    ...children,
  );
  return element;
}
