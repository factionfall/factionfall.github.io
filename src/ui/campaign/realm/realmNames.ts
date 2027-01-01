// The names on the map of an act. They only lie there: whatever is under them can still be tapped, and buttons say their name themselves.
import { type Hex, neighbours, sameHex, toOffset } from "../../../core/hex.ts";
import { el } from "../../el.ts";

export type Named = { readonly hex: Hex; readonly name: string };

/** Above, where no army covers it, unless something else stands there or the map ends. */
export function sideOf(hex: Hex, others: readonly Hex[]): "above" | "under" {
  const { row } = toOffset(hex);
  const over = neighbours(hex).filter((one) => toOffset(one).row < row);
  return row === 0 || over.some((one) => others.some((other) => sameHex(one, other))) ? "under" : "above";
}

/** At the edge a name begins or ends with its sign, or it would be cut off. */
export function edgeOf(hex: Hex, columns: number): "" | " first" | " last" {
  const { column, row } = toOffset(hex);
  if (column === 0) return " first";
  return column === columns - 1 && row % 2 === 1 ? " last" : "";
}

/** `armies`: where they stand, and would cover a name that is under its sign. `at`: puts something into the middle of a hex. */
export const namesOn = (
  named: readonly Named[],
  armies: readonly Hex[],
  columns: number,
  chosen: Hex | null,
  at: (element: HTMLElement, hex: Hex) => HTMLElement,
): HTMLElement[] =>
  named.map(({ hex, name }) => {
    const side = sideOf(
      hex,
      named.map((one) => one.hex),
    );
    const picked = chosen && sameHex(chosen, hex) ? " chosen" : "";
    const lower = armies.some((one) => sameHex(one, hex)) ? " lower" : "";
    const kind = `realm-name ${side}${lower}${edgeOf(hex, columns)}${picked}`;
    return at(el("span", { class: kind, attrs: { "aria-hidden": "true" } }, name), hex);
  });
