// On the page of a squad in the camp: the talent tree with its branches. It is there before anybody may learn, so that
// everybody knows what the training is good for.
import type { LadderSquad, LadderState } from "../../core/ladder.ts";
import { type Perk, perksOf } from "../../core/ladderPerks.ts";
import { skilled } from "../../core/rules.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { LadderDef, StoryPack } from "../../story/types.ts";
import { el } from "../el.ts";
import { amountsText } from "../world/worldEventText.ts";
import { gains, priced } from "./unitCards.ts";

export type OnLearn = (id: string, perk: string) => void;

export function perkTree(
  story: StoryPack,
  def: LadderDef,
  state: LadderState,
  squad: LadderSquad,
  called: string,
  onLearn: OnLearn,
): HTMLElement[] {
  const branches = perksOf(story, def, squad);
  if (!def.perks || branches.length === 0) return [];
  const { perks: known = [], level = 0 } = squad;
  const { level: from, most } = def.perks;
  const item = ({ perk, after, known: has, open }: Perk) => {
    const name = storyText(story.texts, `perk.${perk.id}`);
    // What it brings to this one, with everything that has to come before
    const before = [...known.filter((id) => !after.includes(id) && id !== perk.id), ...after];
    const texts = gains(story, skilled(squad.unit, before), skilled(squad.unit, [...before, perk.id]));
    const label = t("perk.learnLabel", { unit: called, talent: name });
    return el(
      "li",
      { class: has || open ? "" : "muted" },
      el("strong", {}, has ? `${name} ✓` : name),
      ...texts.filter(Boolean).map((text) => el("span", {}, text)),
      ...(has || open ? [] : [el("span", {}, amountsText(story, perk.cost))]),
      ...(open
        ? [priced(story, state, perk.cost, t("perk.learn"), label, () => onLearn(squad.id, perk.id))]
        : []),
    );
  };
  const progress =
    level < from ? t("perk.later", { level: from }) : t("perk.count", { count: known.length, most });
  return [
    el(
      "section",
      { class: "perks" },
      el("h2", {}, t("perk.title")),
      el("p", {}, progress),
      el("p", { class: "muted" }, `${storyText(story.texts, "perks.from")} ${t("perk.back")}`),
      el(
        "div",
        { class: "talent-choice" },
        ...branches.map(({ id, perks }) =>
          el(
            "div",
            { class: "talent" },
            el("h3", {}, storyText(story.texts, `branch.${id}`)),
            el("ol", {}, ...perks.map(item)),
          ),
        ),
      ),
    ),
  ];
}
