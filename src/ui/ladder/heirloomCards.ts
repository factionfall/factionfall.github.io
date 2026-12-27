// In the camp of a ladder: what the whole army has for good, and the choice when it gets something new.
import type { LadderState } from "../../core/ladder.ts";
import { heirloomOffers } from "../../core/ladderHeirlooms.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { LadderDef, StoryPack } from "../../story/types.ts";
import { button } from "../button.ts";
import { el } from "../el.ts";

export type OnHeirloom = (id: string) => void;

const texts = ({ texts }: StoryPack, id: string) => ({
  name: storyText(texts, `heirloom.${id}`),
  info: storyText(texts, `heirloom.${id}.info`),
});

/** Nothing if there is nothing to take now. It can wait, but nobody should overlook it. */
export function heirloomChoice(
  story: StoryPack,
  def: LadderDef,
  state: LadderState,
  onHeirloom: OnHeirloom,
): HTMLElement[] {
  const offers = heirloomOffers(story, def, state);
  if (offers.length === 0) return [];
  const cards = offers.map(({ id }) => {
    const { name, info } = texts(story, id);
    const take = button(t("heirloom.take"), () => onHeirloom(id), "primary");
    take.setAttribute("aria-label", t("heirloom.takeLabel", { heirloom: name }));
    return el("div", { class: "talent heirloom" }, el("strong", {}, name), el("span", {}, info), take);
  });
  return [
    el(
      "section",
      { class: "heirlooms" },
      el("h2", {}, t("heirloom.choose")),
      el("p", { class: "muted" }, t("heirloom.info")),
      el("div", { class: "talent-choice" }, ...cards),
    ),
  ];
}

/** Those one has. Nothing without any. */
export function heirloomList(story: StoryPack, { heirlooms = [] }: LadderState): HTMLElement[] {
  if (heirlooms.length === 0) return [];
  const rows = heirlooms.map((id) => {
    const { name, info } = texts(story, id);
    return el("li", {}, el("strong", {}, name), el("span", { class: "muted" }, info));
  });
  return [el("section", {}, el("h2", {}, t("heirloom.owned")), el("ul", { class: "talent-path" }, ...rows))];
}
