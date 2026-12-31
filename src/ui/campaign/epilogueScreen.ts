// How a story ended: a few sentences, and what became of each of the company.
import { type CampaignState, companyOf } from "../../core/campaign.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { CampaignDef } from "../../story/campaign.ts";
import type { StoryPack } from "../../story/types.ts";
import { button, sureButton } from "../button.ts";
import { el } from "../el.ts";
import type { UnitPicture } from "../world/worldInfo.ts";
import { campaignHeader } from "./campaignStart.ts";

export function epilogueScreen(
  story: StoryPack,
  def: CampaignDef,
  state: CampaignState,
  ending: string,
  picture: UnitPicture,
  on: {
    readonly fresh: readonly HTMLElement[];
    readonly badges: readonly HTMLElement[];
    readonly onAgain: () => void;
    readonly onRestart: () => void;
  },
): HTMLElement {
  const text = (key: string) => storyText(story.texts, key);
  const company = companyOf(story, def, state).map(({ person }) =>
    el(
      "div",
      { class: "city-card unit-card" },
      ...[picture(person.unit, person.faction)].flatMap((canvas) => canvas ?? []),
      el(
        "div",
        { class: "city-text" },
        el("strong", {}, text(`person.${person.id}`)),
        el("span", {}, text(`epilogue.${ending}.${person.id}`)),
      ),
    ),
  );
  return el(
    "div",
    { class: "setup-screen" },
    campaignHeader(story, text(`epilogue.${ending}`)),
    el("p", { class: "campaign-intro" }, text(`epilogue.${ending}.told`)),
    ...on.fresh,
    el("div", { class: "city-cards" }, ...company),
    el("p", { class: "muted" }, t("campaign.end")),
    ...on.badges,
    el(
      "div",
      { class: "camp-ways" },
      button(t("campaign.reconsider"), on.onAgain),
      sureButton(t("campaign.restart"), t("campaign.restartSure"), on.onRestart, { extra: "quiet" }),
    ),
  );
}
