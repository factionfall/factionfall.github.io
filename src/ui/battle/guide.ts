// The tutorial: a box over the board that says one thing at a time and goes on once the player has done it. It never
// holds anybody up: each step can be passed over, and what somebody has already done is not explained anymore.
import { type BattleState, isStanding } from "../../core/battle/state.ts";
import type { Command } from "../../core/commands.ts";
import { fromOffset, type Hex } from "../../core/hex.ts";
import { type Rules, unitDef } from "../../core/rules.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { BattleDef, GuideStepDef, StoryPack } from "../../story/types.ts";
import { button } from "../button.ts";
import { el } from "../el.ts";

export type GuideStep = {
  readonly id: string;
  /** Beginning with 1. */
  readonly number: number;
  readonly all: number;
  readonly at: readonly Hex[];
};

export type Guide = {
  /** Address of where it goes on for whoever has had enough. */
  readonly leave: string;
  readonly textOf: (step: GuideStep) => string;
  /** Null: there is nothing left to say. */
  readonly now: (battle: BattleState) => GuideStep | null;
  readonly did: (command: Command) => void;
  readonly next: (battle: BattleState) => void;
};

export function createGuide(story: StoryPack, { id, guide: steps = [] }: BattleDef, leave: string): Guide {
  const done = new Set<string>();
  let position = 0;
  const over = ({ until }: GuideStepDef, battle: BattleState) =>
    until !== undefined && (done.has(until) || !stillPossible(story, battle, until));
  const now = (battle: BattleState): GuideStep | null => {
    if (battle.winner) return null;
    let step = steps[position];
    while (step && over(step, battle)) {
      position++;
      step = steps[position];
    }
    if (!step) return null;
    const at = (step.at ?? []).map(({ column, row }) => fromOffset(column, row));
    return { id: step.id, number: position + 1, all: steps.length, at };
  };
  return {
    leave,
    textOf: (step) => storyText(story.texts, `battle.${id}.step.${step.id}`),
    now,
    did: ({ type }) => void done.add(type),
    next(battle) {
      if (now(battle)) position++;
    },
  };
}

/** Whether the player can still get to do it in this battle: the last barrel may be gone. */
function stillPossible(rules: Rules, battle: BattleState, until: GuideStepDef["until"]): boolean {
  if (until === "hitObstacle") return Object.keys(battle.obstacles).length > 0;
  if (until !== "useAbility") return true;
  // The player is the attacker, as in every lesson
  return battle.squads.some(
    (squad) =>
      squad.side === "attacker" &&
      isStanding(squad) &&
      (unitDef(rules, squad.unit).abilities ?? []).length > 0,
  );
}

export function guideBox(guide: Guide, onNext: () => void) {
  const text = el("span", { attrs: { "aria-live": "polite" } });
  const count = el("span", { class: "muted" });
  const next = button(t("guide.next"), onNext);
  const leave = el(
    "a",
    {
      class: "button quiet",
      attrs: { href: guide.leave, title: t("guide.leave"), "aria-label": t("guide.leave") },
    },
    "✕",
  );
  const element = el(
    "section",
    { class: "guide", attrs: { "aria-label": t("guide.title") } },
    el("p", {}, count, " ", text),
    next,
    leave,
  );
  return {
    element,
    update(battle: BattleState) {
      const step = guide.now(battle);
      element.hidden = step === null;
      if (!step) return;
      const said = guide.textOf(step);
      // Only what is new is read out
      if (text.textContent !== said) text.textContent = said;
      count.textContent = t("guide.step", { now: step.number, all: step.all });
      next.textContent = t(step.number === step.all ? "guide.last" : "guide.next");
    },
  };
}
