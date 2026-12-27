// A QR code on the screen: always dark on light, because many cameras cannot read it the other way round.
import { t } from "../i18n/i18n.ts";
import { el } from "./el.ts";
import { qrCode } from "./qr.ts";

/** The light border that belongs to every code. */
const QUIET = 4;
const SPACE = "http://www.w3.org/2000/svg";

/** Nothing for a link that is too long: next to it there is always the link itself. */
export function qrImage(link: string): HTMLElement[] {
  const code = qrCode(link);
  if (!code) return [];
  const size = code.length + 2 * QUIET;
  const svg = document.createElementNS(SPACE, "svg");
  svg.setAttribute("viewBox", `${-QUIET} ${-QUIET} ${size} ${size}`);
  svg.setAttribute("shape-rendering", "crispEdges");
  const path = document.createElementNS(SPACE, "path");
  path.setAttribute(
    "d",
    code.flatMap((row, y) => row.flatMap((on, x) => (on ? `M${x} ${y}h1v1h-1z` : []))).join(""),
  );
  svg.append(path);
  return [el("div", { class: "qr", attrs: { role: "img", "aria-label": t("qr.label") } }, svg)];
}
