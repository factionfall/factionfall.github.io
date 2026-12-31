// Badges of a ladder: what one has, and what else would be possible.
import type { Badges } from "../../core/ladderBadges.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { CampaignBadgeDef } from "../../story/campaign.ts";
import type { BadgeDef, StoryPack } from "../../story/types.ts";
import { opponentName } from "../battle/setupScreen.ts";
import { el } from "../el.ts";
import { fold } from "../fold.ts";
import { medal } from "./medal.ts";

/** What has to be done, in one sentence. */
export function goalText({ goal }: Pick<BadgeDef, "goal">): string {
  switch (goal.of) {
    case "chasm":
    case "blast":
    case "lever":
    case "ground":
    case "routed":
      return goal.count === 1 ? t(`badge.${goal.of}One`) : t(`badge.${goal.of}`, goal);
    case "warded":
    case "blow":
      return t(`badge.${goal.of}`, goal);
    case "tier":
      return t("badge.tier", { stars: "✦".repeat(goal.count) });
    case "leader":
    case "circle":
      return t(`badge.${goal.of}`);
    case "unhurt":
      return t("badge.unhurt", goal);
    case "fast":
      return t("badge.fast", goal);
    case "outnumbered":
      return t("badge.outnumbered", goal);
    case "finish":
      return goal.division === 0
        ? t("badge.finishSeries")
        : t("badge.finishDivision", { number: goal.division });
  }
}

type AnyBadge = BadgeDef | CampaignBadgeDef;

function textOf(story: StoryPack, { goal }: AnyBadge): string {
  switch (goal.of) {
    case "act":
      return t("badge.act", { act: storyText(story.texts, `act.${goal.act}`) });
    case "ending":
      return t("badge.ending");
    case "level":
      return t("badge.level", { level: opponentName(story, goal.least) });
    case "settlements":
      return t("badge.settlements", goal);
    default:
      return goalText({ goal });
  }
}

/** How a story can end is not told beforehand. */
const nameOf = (story: StoryPack, { id, goal }: AnyBadge, has: boolean) =>
  goal.of === "ending" && !has ? t("badge.hidden") : storyText(story.texts, `badge.${id}`);

/** The same in one line, where there is no room for a medal. */
export const freshLines = (story: StoryPack, badges: readonly AnyBadge[]): readonly string[] =>
  badges.map((badge) => `${t("badge.freshOne")}: ${nameOf(story, badge, true)}`);

/** `day`: when it was won, if that is worth saying. */
const card = (story: StoryPack, badge: AnyBadge, has: boolean, day = "") =>
  el(
    "li",
    { class: has ? "badge has" : "badge" },
    medal(badge, has),
    el("strong", {}, nameOf(story, badge, has)),
    el("span", { class: "muted" }, textOf(story, badge)),
    ...(day === "" ? [] : [el("span", { class: "badge-day" }, t("badge.has", { date: day }))]),
  );

/** Folded, because it is there to look something up. Nothing without badges. */
export function badgeSection(
  story: StoryPack,
  { badges = [] }: { readonly badges?: readonly AnyBadge[] },
  has: Badges,
  dateOf: (day: number) => string,
): HTMLElement[] {
  if (badges.length === 0) return [];
  const mine = badges.filter(({ id }) => Object.hasOwn(has, id));
  const others = badges.filter((badge) => !mine.includes(badge));
  return [
    fold(
      "more-armies badge-case",
      el(
        "summary",
        {},
        el("strong", {}, t("badge.title", { count: mine.length, all: badges.length })),
        ...(mine.length > 0
          ? [el("span", { class: "medal-row" }, ...mine.map((badge) => medal(badge, true)))]
          : []),
      ),
      el(
        "ul",
        { class: "badges" },
        ...mine.map((badge) => card(story, badge, true, dateOf(has[badge.id] ?? 0))),
        ...others.map((badge) => card(story, badge, false)),
      ),
    ),
  ];
}

/** Right after the battle that has brought them. */
export const freshBadges = (story: StoryPack, badges: readonly AnyBadge[]): HTMLElement[] =>
  badges.length === 0
    ? []
    : [
        el(
          "section",
          { class: "unlocked" },
          el("h2", {}, t(badges.length === 1 ? "badge.freshOne" : "badge.fresh")),
          el("ul", { class: "badges fresh" }, ...badges.map((badge) => card(story, badge, true))),
        ),
      ];
