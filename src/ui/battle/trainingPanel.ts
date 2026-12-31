// For the weaker of two people: trainings to hand out before it begins in earnest (GAME_DESIGN §6). It lies over the board like the
// boons and comes back with the next own squad, as long as something is left.
import { findSquad, isStanding } from "../../core/battle/state.ts";
import { trainedOf, trainingsNow } from "../../core/battle/training.ts";
import { unitDef } from "../../core/rules.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { SessionView } from "../../session/session.ts";
import type { GrowthDef, StoryPack } from "../../story/types.ts";
import { button } from "../button.ts";
import { el } from "../el.ts";
import { valueTexts } from "../ladder/unitCards.ts";
import { fullName, type Names } from "./names.ts";
import type { Portraits } from "./orderBar.ts";

export function trainingPanel(
  story: StoryPack & Names,
  portraits: Portraits,
  onTrain: (target: string, growth: string) => void,
  /** Somebody else shall decide about all that is left. */
  onAll: () => void,
  onUndo: () => void,
): {
  readonly element: HTMLElement;
  /** `quiet`: something is being played, or the AI plays. */
  readonly update: (view: SessionView, quiet: boolean) => void;
} {
  const element = el("section", { class: "boons", attrs: { "aria-label": t("training.title") } });
  element.hidden = true;
  /** The turn in which the player wanted to look first. */
  let later: string | null = null;
  return {
    element,
    update(view, quiet) {
      const { battle } = view.state;
      const { trainings } = battle ?? {};
      const active = battle && findSquad(battle, battle.active);
      const open = new Set(
        view.legal.flatMap((command) => (command.type === "trainSquad" ? command.target : [])),
      );
      const turn = `${battle?.round} ${battle?.active}`;
      const was = element.hidden;
      const focused = element.contains(document.activeElement) ? document.activeElement?.id : null;
      element.hidden = quiet || !trainings || !active || open.size === 0 || later === turn;
      if (element.hidden || !battle || !trainings || !active) return;
      const own = battle.squads.filter((one) => one.side === active.side && isStanding(one));
      const rows = own.map((squad) => {
        const { health, attack, initiative } = unitDef(story, squad.unit);
        const done = trainedOf(trainings, squad);
        const called = fullName(story, squad);
        const picture = portraits(squad.unit.split("~")[0] ?? squad.unit, squad.side);
        const buttons = trainingsNow(story).map((growth) => {
          const text = valueTexts(times(growth, trainings.times)).join(" · ");
          const press = button(text, () => onTrain(squad.id, growth.id));
          const name = storyText(story.texts, `growth.${growth.id}`);
          press.id = `train-${squad.id}-${growth.id}`;
          press.disabled = !open.has(squad.id);
          press.setAttribute(
            "aria-label",
            t("training.label", { squad: called, growth: `${name}, ${text}` }),
          );
          return press;
        });
        return el(
          "li",
          {},
          ...(picture ? [picture] : []),
          el(
            "span",
            {},
            el("strong", {}, called),
            el("span", { class: "muted" }, t("training.now", { health, attack, initiative })),
            el("span", { class: "muted" }, t("training.done", { done, most: trainings.each })),
          ),
          el("span", { class: "training-ways" }, ...buttons),
        );
      });
      const wait = button(t("boon.later"), () => {
        later = turn;
        element.hidden = true;
      });
      const { scrollTop } = element;
      element.replaceChildren(
        el("h2", {}, t("training.title")),
        el("p", {}, t("training.info", { count: trainings.left })),
        el("ul", { class: "trainees" }, ...rows),
        el(
          "div",
          { class: "training-ways" },
          button(t("training.all"), onAll, "primary"),
          ...(view.canUndo ? [button(t("battle.undo"), onUndo)] : []),
          wait,
        ),
      );
      element.scrollTop = scrollTop;
      // Everything has been drawn anew, and whoever plays with keys goes on where they were
      const before = focused ? element.querySelector<HTMLButtonElement>(`#${focused}:enabled`) : null;
      (
        before ?? (was || focused ? element.querySelector<HTMLButtonElement>("button:enabled") : null)
      )?.focus();
    },
  };
}

const times = ({ health = 0, attack = 0, armour = 0, initiative = 0 }: GrowthDef, count: number) => ({
  ...{ health: health * count, attack: attack * count, armour: armour * count },
  initiative: initiative * count,
});
