// The frame around the small stage of the title screen: where it is drawn, and a button that makes it stop.
import { t } from "../i18n/i18n.ts";
import { el } from "./el.ts";

export function stageFrame(playing: boolean, onPlay: (playing: boolean) => void) {
  // Nothing in it has to be known: it is only for fun
  const area = el("div", { class: "stage-area", attrs: { "aria-hidden": "true" } });
  let plays = playing;
  const toggle = el("button", {
    class: "stage-toggle",
    attrs: { type: "button" },
    on: {
      click() {
        plays = !plays;
        label();
        onPlay(plays);
      },
    },
  });
  const label = () => {
    toggle.textContent = plays ? "⏸︎" : "▶︎";
    toggle.setAttribute("aria-label", t(plays ? "title.stageOff" : "title.stageOn"));
  };
  label();
  toggle.hidden = true;
  const element = el("div", { class: "stage" }, area, toggle);
  return {
    element,
    area,
    /** There is something to see. `moves`: and something to stop. */
    open(moves: boolean) {
      toggle.hidden = !moves;
      element.classList.add("open");
    },
    /** Nothing to see: it takes no room. */
    drop: () => element.remove(),
  };
}
