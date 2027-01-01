// The camp between two battles of a campaign: the company around a fire, what comes next, and who may rise.
import { type CampaignState, type Companion, companyOf, nowIn, tallyOf } from "../../core/campaign.ts";
import { absentIn } from "../../core/campaignBattle.ts";
import { unitDef } from "../../core/rules.ts";
import type { Difficulty } from "../../core/state.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { CampaignDef, ChapterDef } from "../../story/campaign.ts";
import type { StoryPack } from "../../story/types.ts";
import { unitName } from "../battle/names.ts";
import { opponentName } from "../battle/setupScreen.ts";
import { skillTexts, unitFacts } from "../battle/squadText.ts";
import { button, sureButton } from "../button.ts";
import { el } from "../el.ts";
import { fold } from "../fold.ts";
import { gains, talentText } from "../ladder/unitCards.ts";
import type { UnitPicture } from "../world/worldInfo.ts";
import { campaignHeader } from "./campaignStart.ts";
import { oddsText, unitsText } from "./realm/realmText.ts";

/** Whoever can go into the next battle with an army of their own (`ChapterDef.band`). */
export type Ready = {
  readonly person: string;
  readonly faction: string;
  readonly unit: string;
  readonly squads: readonly { readonly unit: string; readonly health: number }[];
  /** Of the leader, in percent. */
  readonly health: number;
  /** How strong they are, in percent of the enemy. */
  readonly odds: number;
};

export type OnFire = {
  /** Badges that have just been won, and all of them. */
  readonly fresh: readonly HTMLElement[];
  readonly badges: readonly HTMLElement[];
  readonly onFight: (chapter: string, person?: string) => void;
  /** Who can go. None where the company goes itself. */
  readonly ready: (chapter: ChapterDef) => readonly Ready[];
  /** Whether a wall keeps one of the enemies away. */
  readonly warded: (chapter: ChapterDef) => boolean;
  /** Back to the first round of the map. Null: there is no such thing. */
  readonly onAnew: (() => void) | null;
  readonly onRise: (person: string, unit: string) => void;
  /** Null: nobody has anything to tell. */
  readonly onListen: (() => void) | null;
  /** Null: nobody has lost, or it is as easy as it gets. */
  readonly easier: { readonly level: Difficulty; readonly take: () => void } | null;
  readonly onRestart: () => void;
};

export function fireScreen(
  story: StoryPack,
  def: CampaignDef,
  state: CampaignState,
  picture: UnitPicture,
  on: OnFire,
): HTMLElement {
  const text = (key: string) => storyText(story.texts, key);
  const now = nowIn(def, state);
  const company = companyOf(story, def, state);
  const tally = tallyOf(def, state);
  const counting = def.acts.find(({ turn }) => turn?.tallies)?.id;
  const around = company.map(({ person, hurt }) =>
    el(
      "figure",
      { class: hurt ? "hurt" : "" },
      ...[picture(person.unit, person.faction)].flatMap((canvas) => canvas ?? []),
      el("figcaption", {}, text(`person.${person.id}`)),
    ),
  );
  return el(
    "div",
    { class: "setup-screen" },
    campaignHeader(story, now ? text(`act.${now.act}`) : text(`campaign.${def.id}`)),
    el(
      "section",
      { class: "fire" },
      el("div", { class: "fire-company" }, ...around),
      ...(on.onListen ? [button(t("campaign.listen"), on.onListen)] : []),
    ),
    ...on.fresh,
    ...(state.lost > 0 ? [defeat(story, on)] : []),
    ...(tally === null
      ? []
      : [el("p", { class: "tally" }, text(`act.${counting}.tally`).replace("{count}", `${tally}`))]),
    ...(now && now.open.length > 1
      ? [el("p", {}, t(now.left === 1 ? "campaign.lastVisit" : "campaign.visits", { count: now.left }))]
      : []),
    ...(now
      ? now.open.map((chapter) => chapterCard(story, state, chapter, picture, on))
      : [el("section", { class: "chapter" }, el("p", {}, t("campaign.over")))]),
    el(
      "section",
      {},
      el("h2", {}, t("campaign.company")),
      el("div", { class: "city-cards" }, ...company.map((one) => companionCard(story, one, picture, on))),
    ),
    ...on.badges,
    el(
      "div",
      { class: "camp-ways" },
      ...(on.onAnew ? [sureButton(t("realm.anew"), t("realm.anewSure"), on.onAnew, { extra: "quiet" })] : []),
      sureButton(t("campaign.restart"), t("campaign.restartSure"), on.onRestart, { extra: "quiet" }),
    ),
  );
}

function defeat(story: StoryPack, { easier }: OnFire): HTMLElement {
  return el(
    "section",
    { class: "chapter" },
    el("p", {}, t("campaign.lost")),
    ...(easier
      ? [button(t("campaign.easier", { level: opponentName(story, easier.level) }), easier.take)]
      : []),
  );
}

function chapterCard(
  story: StoryPack,
  state: CampaignState,
  chapter: ChapterDef,
  picture: UnitPicture,
  { onFight, ready, warded }: OnFire,
): HTMLElement {
  const text = (key: string) => storyText(story.texts, key);
  const away = chapter.band ? [] : absentIn(state, chapter).map((id) => text(`person.${id}`));
  const armies = ready(chapter).map((army) => {
    const name = text(`person.${army.person}`);
    const full = army.squads.reduce((sum, { unit }) => sum + unitDef(story, unit).health, 0);
    const left = army.squads.reduce((sum, { health }) => sum + health, 0);
    return el(
      "div",
      { class: "city-card unit-card" },
      ...[picture(army.unit, army.faction)].flatMap((canvas) => canvas ?? []),
      el(
        "div",
        { class: "city-text" },
        el("strong", {}, t("realm.army", { name })),
        el(
          "span",
          {},
          unitsText(
            story,
            army.squads.map(({ unit }) => unit),
          ),
        ),
        el("span", { class: "muted" }, t("realm.health", { health: left, full })),
        el("span", {}, t("realm.odds", { name, odds: oddsText(army.odds) })),
        button(t("realm.send", { name }), () => onFight(chapter.id, army.person), "primary"),
      ),
    );
  });
  return el(
    "section",
    { class: "chapter" },
    el("h2", {}, text(`chapter.${chapter.id}`)),
    el("p", {}, text(`chapter.${chapter.id}.aim`)),
    ...(chapter.boss ? [el("p", {}, t("realm.boss"))] : []),
    ...(warded(chapter) ? [el("p", { class: "muted" }, t("realm.warded"))] : []),
    ...(away.length > 0 ? [el("p", { class: "muted" }, t("campaign.away", { names: away.join(", ") }))] : []),
    ...(chapter.band
      ? [el("h3", {}, t("realm.choose")), el("div", { class: "city-cards realm-armies" }, ...armies)]
      : [button(t("campaign.fight"), () => onFight(chapter.id), "primary")]),
  );
}

export function companionCard(
  story: StoryPack,
  { person, unit, hurt, rises }: Companion,
  picture: UnitPicture,
  { onRise }: Pick<OnFire, "onRise">,
): HTMLElement {
  const name = storyText(story.texts, `person.${person.id}`);
  const ways = rises.map((to) =>
    el(
      "div",
      { class: "talent" },
      el("strong", {}, talentText(story, to)),
      ...gains(story, unit, to)
        .filter(Boolean)
        .map((gain) => el("span", {}, gain)),
      button(t("campaign.rise"), () => onRise(person.id, to), "primary"),
    ),
  );
  return el(
    "div",
    { class: "city-card unit-card" },
    ...[picture(person.unit, person.faction)].flatMap((canvas) => canvas ?? []),
    el(
      "div",
      { class: "city-text" },
      el("strong", {}, t("ladder.called", { name, unit: unitName(story, unit) })),
      el("span", {}, storyText(story.texts, `person.${person.id}.about`)),
      ...(hurt ? [el("span", { class: "hurt-note" }, t("campaign.hurt"))] : []),
      fold(
        `companion-${person.id}`,
        el("summary", {}, t("campaign.skills")),
        el("span", { class: "muted" }, unitFacts(story, unit).join(" · ")),
        ...skillTexts(story, unit).map((skill) => el("span", {}, skill)),
      ),
      ...(ways.length > 0
        ? [el("strong", {}, t("campaign.rises", { name })), el("div", { class: "talent-choice" }, ...ways)]
        : []),
    ),
  );
}
