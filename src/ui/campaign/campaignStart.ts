// Before a campaign: what it is about, and how strong the AI is.
import { DIFFICULTIES, type Difficulty } from "../../core/state.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { CampaignDef } from "../../story/campaign.ts";
import type { StoryPack } from "../../story/types.ts";
import { opponentName } from "../battle/setupScreen.ts";
import { button } from "../button.ts";
import { choiceCards } from "../choiceCards.ts";
import { el } from "../el.ts";
import { campaignHash, storyHash } from "../route.ts";

export const campaignLinks = (story: StoryPack): HTMLElement[] =>
  (story.campaigns ?? []).map(({ id }) =>
    el(
      "a",
      { class: "button primary", attrs: { href: campaignHash(story.id, id) } },
      t("campaign.link", { name: storyText(story.texts, `campaign.${id}`) }),
    ),
  );

export const campaignHeader = (story: StoryPack, title: string, ...actions: readonly Node[]): HTMLElement =>
  el(
    "header",
    { class: "setup-header" },
    el("a", { class: "button", attrs: { href: storyHash(story.id) } }, t("campaign.back")),
    el("h1", {}, title),
    ...actions,
  );

export function campaignStart(
  story: StoryPack,
  { id }: CampaignDef,
  chosen: Difficulty,
  badges: readonly HTMLElement[],
  onStart: (level: Difficulty) => void,
): HTMLElement {
  let level = chosen;
  const levels = DIFFICULTIES.map((value) => ({
    value,
    title: opponentName(story, value),
    text: t(`opponentInfo.${value}`),
  }));
  return el(
    "div",
    { class: "setup-screen" },
    campaignHeader(
      story,
      storyText(story.texts, `campaign.${id}`),
      button(t("campaign.start"), () => onStart(level), "primary"),
    ),
    el("p", { class: "campaign-intro" }, storyText(story.texts, `campaign.${id}.intro`)),
    choiceCards("level", t("ladder.level"), levels, chosen, (next) => {
      level = next;
    }),
    el("p", { class: "muted" }, t("campaign.levelLater")),
    ...badges,
  );
}
