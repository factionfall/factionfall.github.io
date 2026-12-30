// The practice battles of a story as cards, in the order in which they build on each other.
import { storyText, t } from "../i18n/i18n.ts";
import type { BattleDef, StoryPack } from "../story/types.ts";
import { button } from "./button.ts";
import { el } from "./el.ts";
import { riddleLink } from "./riddleScreen.ts";
import { battleHash, benchHash, practiceHash, puzzlesHash, storyHash } from "./route.ts";

export const practiceBattles = ({ battles }: Pick<StoryPack, "battles">): readonly BattleDef[] =>
  battles.filter(({ practice }) => practice);

export const puzzlesOf = ({ battles }: Pick<StoryPack, "battles">): readonly BattleDef[] =>
  battles.filter(({ puzzle }) => puzzle);

/** Neither to practise nor to solve: a battle that a story shows on its own. */
export const openBattles = ({ battles }: Pick<StoryPack, "battles">): readonly BattleDef[] =>
  battles.filter(({ practice, puzzle, guide }) => !practice && !puzzle && !guide);

/** The battle that explains the game. */
export const tutorialOf = ({ battles }: Pick<StoryPack, "battles">): BattleDef | null =>
  battles.find(({ guide }) => guide) ?? null;

export const lessonOf = ({ texts }: Pick<StoryPack, "texts">, { id }: BattleDef): string =>
  storyText(texts, `battle.${id}.lesson`);

/** Out of a battle, to where the player chose it. */
export function backLink(story: StoryPack, { practice, puzzle }: BattleDef): HTMLElement {
  if (puzzle) return el("a", { class: "button", attrs: { href: puzzlesHash(story.id) } }, t("puzzles.back"));
  return practice
    ? el("a", { class: "button", attrs: { href: practiceHash(story.id) } }, t("practice.back"))
    : el("a", { class: "button", attrs: { href: storyHash(story.id) } }, t("battle.back"));
}

export function tutorialLink(story: StoryPack): HTMLElement[] {
  const def = tutorialOf(story);
  return def
    ? [el("a", { class: "button", attrs: { href: battleHash(story.id, def.id) } }, t("guide.title"))]
    : [];
}

/** For somebody who is here for the first time. `onNo`: does not want to be asked again. */
export function tutorialInvite(story: StoryPack, onNo: () => void): HTMLElement[] {
  const def = tutorialOf(story);
  if (!def) return [];
  const no = () => {
    onNo();
    element.remove();
  };
  const element = el(
    "section",
    { class: "invite" },
    el("h2", {}, t("guide.new")),
    el("p", {}, t("guide.info")),
    el(
      "div",
      { class: "camp-ways" },
      el("a", { class: "button primary", attrs: { href: battleHash(story.id, def.id) } }, t("guide.start")),
      button(t("guide.no"), no),
    ),
  );
  return [element];
}

/** Nothing where there is nothing to practise. */
export const practiceLink = (story: StoryPack): HTMLElement[] =>
  practiceBattles(story).length > 0
    ? [el("a", { class: "button", attrs: { href: practiceHash(story.id) } }, t("practice.title"))]
    : [];

export const puzzlesLink = (story: StoryPack): HTMLElement[] =>
  puzzlesOf(story).length > 0
    ? [el("a", { class: "button", attrs: { href: puzzlesHash(story.id) } }, t("puzzles.title"))]
    : [];

export const practiceScreen = (story: StoryPack): HTMLElement =>
  battleList(story, practiceBattles(story), { title: t("practice.title"), intro: t("practice.intro") });

/** All of them are open from the beginning: whoever is stuck tries another one. */
export function puzzlesScreen(story: StoryPack, solved: ReadonlySet<string>): HTMLElement {
  const all = puzzlesOf(story);
  const count = all.filter(({ id }) => solved.has(id)).length;
  const intro = `${t("puzzles.intro")} ${t("puzzles.count", { count, all: all.length })}`;
  // Only where there are armies to choose from
  const build = el("a", { class: "button", attrs: { href: benchHash(story.id) } }, t("bench.title"));
  const more = story.ladders?.length ? [...riddleLink(story), build] : [];
  return battleList(story, all, { title: t("puzzles.title"), intro, more }, solved);
}

function battleList(
  story: StoryPack,
  battles: readonly BattleDef[],
  {
    title,
    intro,
    more = [],
  }: { readonly title: string; readonly intro: string; readonly more?: readonly HTMLElement[] },
  solved: ReadonlySet<string> = new Set(),
): HTMLElement {
  const card = (def: BattleDef, index: number) =>
    el(
      "a",
      { class: "story-card", attrs: { href: battleHash(story.id, def.id) } },
      el("strong", {}, `${index + 1}. ${storyText(story.texts, `battle.${def.id}`)}`),
      el("span", {}, lessonOf(story, def)),
      ...(solved.has(def.id) ? [el("span", { class: "solved" }, t("puzzles.solved"))] : []),
    );
  return el(
    "div",
    { class: "setup-screen" },
    el(
      "header",
      { class: "setup-header" },
      el("a", { class: "button", attrs: { href: storyHash(story.id) } }, t("practice.leave")),
      el("h1", {}, title),
      ...more,
    ),
    el("p", {}, intro),
    el("ol", { class: "stories" }, ...battles.map((def, index) => el("li", {}, card(def, index)))),
  );
}
