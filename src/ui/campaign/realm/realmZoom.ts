// Closer to the map or further away from it: two fingers, the wheel, keys and two buttons. One finger scrolls it as any other page, and
// the mouse can take hold of it, as on the battlefield.
import { t } from "../../../i18n/i18n.ts";
import { el } from "../../el.ts";

/** 1 = as large as it is at first, which on a phone is about a thumb for each hex. */
export const CLOSEST = 2.5;
const PRESSED = 1.4;
/** Below this distance the mouse has only trembled. CSS pixels. */
const SLOP = 6;

type Point = { readonly x: number; readonly y: number };
type Size = { readonly width: number; readonly height: number };

/** Also after a battle, and as soon as the map is drawn anew. */
let zoom = 1;

/** From how far away all of it is seen at once. `sheet`: its size at 1. */
export const furthest = (view: Size, sheet: Size): number =>
  Math.min(1, view.width / sheet.width, view.height / sheet.height);

export const zoomedBy = (now: number, factor: number, least: number): number =>
  Math.max(least, Math.min(CLOSEST, now * factor));

/** `middle`: around the map, and it stays when the map inside is drawn anew. */
export function zoomable(middle: HTMLElement): HTMLElement {
  const show = () => {
    middle.style.setProperty("--zoom", zoom.toFixed(4));
    // What says how many there are stays readable for longer, and then it shrinks as well
    middle.style.setProperty("--tags", Math.min(1, zoom * 1.25).toFixed(4));
  };
  show();
  const sheetOf = () => {
    const map = middle.querySelector<HTMLElement>(".realm-map");
    const sheet = map?.querySelector<HTMLElement>(".realm-sheet");
    return map && sheet ? { map, sheet } : null;
  };

  /** What lies under `at` stays there. */
  function zoomTo(at: Point | null, factor: number): void {
    const found = sheetOf();
    if (!found) return;
    const { map, sheet } = found;
    const [view, before] = [map.getBoundingClientRect(), sheet.getBoundingClientRect()];
    const full = { width: before.width / zoom, height: before.height / zoom };
    const next = zoomedBy(zoom, factor, furthest(view, full));
    if (next === zoom) return;
    const { x, y } = at ?? { x: view.left + view.width / 2, y: view.top + view.height / 2 };
    const part = { x: (x - before.left) / before.width, y: (y - before.top) / before.height };
    zoom = next;
    show();
    const after = sheet.getBoundingClientRect();
    map.scrollLeft += after.left + part.x * after.width - x;
    map.scrollTop += after.top + part.y * after.height - y;
  }

  // Fingers move more often than there are pictures
  let waiting: { at: Point; factor: number } | null = null;
  const soon = (at: Point, factor: number) => {
    if (!waiting)
      requestAnimationFrame(() => {
        if (waiting) zoomTo(waiting.at, waiting.factor);
        waiting = null;
      });
    waiting = { at, factor: (waiting?.factor ?? 1) * factor };
  };

  let apart: number | null = null;
  const fingers = ({ touches }: TouchEvent) => {
    const [a, b] = [touches[0], touches[1]];
    if (!a || !b) return null;
    const at = { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 };
    return { at, far: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) };
  };
  let held: Point | null = null;
  const onTouch = (event: TouchEvent) => {
    const now = fingers(event);
    // Without this the browser scrolls, or takes it for a tap
    if (now && event.cancelable) event.preventDefault();
    if (now && apart !== null) {
      const map = sheetOf()?.map;
      if (map && held) {
        map.scrollLeft -= now.at.x - held.x;
        map.scrollTop -= now.at.y - held.y;
      }
      soon(now.at, now.far / apart);
    }
    apart = now?.far ?? null;
    held = now?.at ?? null;
  };
  for (const name of ["touchstart", "touchmove", "touchend", "touchcancel"] as const)
    middle.addEventListener(name, onTouch, { passive: false });

  middle.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      // Firefox counts in lines. Browsers report a pinch on a touchpad as Ctrl + small steps
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      soon({ x: event.clientX, y: event.clientY }, Math.exp(-pixels * (event.ctrlKey ? 0.01 : 0.002)));
    },
    { passive: false },
  );
  middle.addEventListener("keydown", ({ key }) => {
    if (key === "+" || key === "=") zoomTo(null, PRESSED);
    if (key === "-") zoomTo(null, 1 / PRESSED);
  });

  // The mouse has no finger to scroll with
  let grip: { readonly start: Point; last: Point; moved: boolean } | null = null;
  const drag = ({ clientX: x, clientY: y }: PointerEvent) => {
    const map = sheetOf()?.map;
    if (!grip || !map) return;
    if (!grip.moved && Math.hypot(x - grip.start.x, y - grip.start.y) < SLOP) return;
    grip.moved = true;
    map.scrollLeft -= x - grip.last.x;
    map.scrollTop -= y - grip.last.y;
    grip.last = { x, y };
  };
  const release = () => {
    window.removeEventListener("pointermove", drag);
    // The click comes only after this
    setTimeout(() => {
      grip = null;
    });
  };
  middle.addEventListener("pointerdown", ({ pointerType, button, clientX: x, clientY: y }) => {
    if (pointerType !== "mouse" || button !== 0) return;
    grip = { start: { x, y }, last: { x, y }, moved: false };
    // Also once it has left the map
    window.addEventListener("pointermove", drag);
    window.addEventListener("pointerup", release, { once: true });
  });
  middle.addEventListener("click", (event) => grip?.moved && event.stopPropagation(), { capture: true });

  const press = (sign: string, label: string, factor: number) =>
    el(
      "button",
      {
        attrs: { type: "button", "aria-label": label, title: label },
        on: { click: () => zoomTo(null, factor) },
      },
      sign,
    );
  return el(
    "div",
    { class: "realm-zoom" },
    press("+", t("realm.closer"), PRESSED),
    press("−", t("realm.further"), 1 / PRESSED),
  );
}
