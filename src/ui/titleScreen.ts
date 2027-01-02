// Start screen: choose a story and the language. Each story shows itself in its own colours and font.
import { chooseLanguage, LANGUAGES, type Language, language, localized, t } from "../i18n/i18n.ts";
import type { StoryIndexEntry } from "../story/types.ts";
import { el } from "./el.ts";
import { campaignHash, storyHash } from "./route.ts";
import { themeVars } from "./theme.ts";

export type TitleOptions = {
  readonly stories: readonly StoryIndexEntry[];
  readonly onLanguage: (language: Language) => void;
  readonly onUpdate: () => void;
  /** Somebody wants to know first what the new version brings. */
  readonly onChanges: () => void;
  readonly onInstall: () => void;
  readonly onRefuseInstall: () => void;
  /** The version that is running. */
  readonly release: string;
  /** Whether readings lie over the screen. */
  readonly meter: boolean;
  readonly onMeter: (shown: boolean) => void;
  readonly recommend: HTMLElement;
  /** Games with others who are somewhere else. */
  readonly network: HTMLElement;
  /** Takes a saved game to another browser. */
  readonly carry: HTMLElement;
  /** Null: nobody asks for donations. */
  readonly donate: HTMLElement | null;
  /** How large menus are. */
  readonly menuSize: HTMLElement;
  /** Where figures of a story play. */
  readonly stage: HTMLElement;
};

export type TitleScreen = {
  readonly element: HTMLElement;
  readonly showOffline: (storyId: string) => void;
  /** Who awaits somebody behind a card, by its address. */
  readonly showHeroes: (href: string, heroes: readonly Node[]) => void;
  /** Null: there is none. */
  readonly showUpdate: (next: NextVersion | null) => void;
  /** Null: nothing is said about it. */
  readonly showInstall: (way: "button" | "share" | null) => void;
  /** The letters of the name hop, 0 to 1. */
  readonly shake: (strength: number) => void;
};

/** `ready`: complete, otherwise still loading. */
type NextVersion = { readonly state: "there" | "loading" | "failed"; readonly release: string | null };

export function titleScreen({
  stories,
  onLanguage,
  onUpdate,
  onChanges,
  onInstall,
  onRefuseInstall,
  release,
  meter,
  onMeter,
  recommend,
  network,
  carry,
  donate,
  menuSize,
  stage,
}: TitleOptions): TitleScreen {
  // Empty at first: a live region announces only what appears in it later
  const update = el("div", { class: "update", attrs: { role: "status" } });
  const news = el("p");
  const change = el(
    "button",
    { class: "button", attrs: { type: "button" }, on: { click: onUpdate } },
    t("title.updateNow"),
  );
  const changes = el(
    "button",
    { class: "button", attrs: { type: "button" }, on: { click: onChanges } },
    t("title.changes"),
  );
  const install = el("div", { class: "update install", attrs: { role: "status" } });
  const name = hoppingName("Factionfall");
  const cards = stories.flatMap((story) => [
    storyCard(story, storyHash(story.id)),
    ...(story.campaigns ?? []).map(({ id, name, intro }) =>
      storyCard({ ...story, name, intro }, campaignHash(story.id, id)),
    ),
  ]);
  const element = el(
    "div",
    { class: "title-screen" },
    el(
      "div",
      { class: "title-hero" },
      el(
        "header",
        { class: "title-header" },
        el("div", {}, name.element, el("p", { class: "tagline" }, t("title.tagline"))),
        languageChoice(onLanguage),
      ),
      stage,
    ),
    update,
    install,
    ...(cards.length > 1 ? [el("h2", {}, t("title.choose"))] : []),
    el("ul", { class: "stories" }, ...cards.map((card) => el("li", {}, card.element))),
    network,
    carry,
    recommend,
    ...(donate ? [donate] : []),
    menuSize,
    meterChoice(meter, onMeter),
    el("p", { class: "muted" }, t("title.version", { version: release })),
  );
  return {
    element,
    shake: name.hop,
    showOffline(storyId) {
      for (const card of cards) if (card.story === storyId) card.showOffline();
    },
    showHeroes(href, heroes) {
      for (const card of cards) if (card.href === href) card.heroes.replaceChildren(...heroes);
    },
    showInstall(way) {
      if (!way) return install.replaceChildren();
      const plain = (text: string, click: () => void) =>
        el("button", { class: "button", attrs: { type: "button" }, on: { click } }, text);
      install.replaceChildren(
        el("p", {}, t(way === "button" ? "title.install" : "title.installShare")),
        ...(way === "button" ? [plain(t("title.installNow"), onInstall)] : []),
        plain(t("title.installLater"), onRefuseInstall),
      );
    },
    showUpdate(next) {
      if (!next) return update.replaceChildren();
      const version = next.release;
      const loading = next.state === "loading";
      const text =
        next.state === "failed"
          ? t("title.updateFailed")
          : version
            ? t(loading ? "title.loadingVersion" : "title.updateTo", { version })
            : t(loading ? "title.loadingUpdate" : "title.update");
      if (news.textContent !== text) news.textContent = text;
      if (!news.isConnected) update.append(news);
      if (loading) change.remove();
      else if (!change.isConnected) news.after(change);
      // Also while it loads: that is the time to read
      if (!changes.isConnected) update.append(changes);
    },
  };
}

/** Each letter on its own feet. Read out it is one word all the same. */
function hoppingName(name: string) {
  const letters = [...name].map((letter) => {
    const one = el("span", { attrs: { "aria-hidden": "true" } }, letter);
    one.addEventListener("click", () => hop(one, 1, 0));
    return one;
  });
  const element = el("h1", { class: "hopping", attrs: { "aria-label": name } }, ...letters);
  return {
    element,
    hop(strength: number) {
      for (const [index, one] of letters.entries()) hop(one, strength, index);
    },
  };
}

function hop(letter: HTMLElement, strength: number, index: number): void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const tilt = (index % 2 === 0 ? -1 : 1) * 9 * strength;
  letter.animate(
    [
      { transform: "none" },
      { transform: `translateY(${-0.42 * strength}em) rotate(${tilt}deg)`, offset: 0.4, easing: "ease-in" },
      { transform: "scale(1.1, 0.86)", offset: 0.75 },
      { transform: "none" },
    ],
    { duration: 480, delay: index * 28, easing: "ease-out" },
  );
}

// One link around everything: the whole card is the touch target
function storyCard({ id, name, intro, theme }: StoryIndexEntry, href: string) {
  const offline = el("span", { class: "muted" });
  const heroes = el("span", { class: "story-heroes", attrs: { "aria-hidden": "true" } });
  const element = el(
    "a",
    { class: "story-card", vars: themeVars(theme), attrs: { href } },
    el("strong", { class: "story-name" }, localized(name) ?? id),
    el("span", { class: "story-intro" }, localized(intro) ?? ""),
    heroes,
    el("span", { class: "story-start" }, el("span", { class: "button primary" }, t("title.play")), offline),
  );
  return {
    element,
    href,
    heroes,
    story: id,
    showOffline() {
      offline.textContent = t("title.offline");
    },
  };
}

function meterChoice(shown: boolean, onMeter: (shown: boolean) => void): HTMLElement {
  const box: HTMLInputElement = el("input", {
    attrs: { type: "checkbox", checked: shown },
    on: { change: () => onMeter(box.checked) },
  });
  return el("label", { class: "language muted" }, box, t("title.meter"));
}

function languageChoice(onLanguage: (language: Language) => void): HTMLElement {
  const select = el(
    "select",
    { on: { change: () => onLanguage(chooseLanguage([select.value])) } },
    ...LANGUAGES.map(({ id, name }) =>
      el("option", { attrs: { value: id, lang: id, selected: id === language() } }, name),
    ),
  );
  return el("label", { class: "language" }, t("title.language"), select);
}
