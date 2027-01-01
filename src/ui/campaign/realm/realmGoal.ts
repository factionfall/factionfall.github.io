// What an act on a map is about: how many rounds are left, what there is to spend, and who comes in the end.
import { incomeOf, type RealmState } from "../../../core/realm/state.ts";
import { storyText, t } from "../../../i18n/i18n.ts";
import type { ActDef, ChapterDef } from "../../../story/campaign.ts";
import type { RealmDef } from "../../../story/realm.ts";
import type { StoryPack } from "../../../story/types.ts";
import { el } from "../../el.ts";
import { fold } from "../../fold.ts";
import { signedText } from "../../world/worldEventText.ts";
import { resourceSign } from "./price.ts";
import { unitsText } from "./realmText.ts";

type RealmAct = ActDef & { readonly realm: RealmDef };

export function goal(story: StoryPack, act: RealmAct, realm: RealmState): HTMLElement {
  const def = act.realm;
  const text = (key: string) => storyText(story.texts, key);
  const left = def.rounds - realm.round + 1;
  const bar = el("progress", {
    attrs: {
      max: def.rounds,
      value: realm.round - 1,
      "aria-label": t("realm.round", { round: realm.round, rounds: def.rounds }),
    },
  });
  return el(
    "div",
    { class: "realm-goal" },
    el(
      "strong",
      {},
      (left === 1 ? text(`act.${act.id}.last`) : text(`act.${act.id}.goal`)).replace("{count}", `${left}`),
    ),
    bar,
  );
}

export function purse(story: StoryPack, def: RealmDef, realm: RealmState): HTMLElement {
  const income = incomeOf(def, realm);
  return el(
    "ul",
    { class: "realm-purse" },
    ...Object.keys(def.purse).map((id) =>
      el(
        "li",
        {},
        el("span", { class: "visually-hidden" }, `${storyText(story.texts, `resource.${id}`)} `),
        resourceSign(story, id),
        el("strong", {}, `${realm.purse[id] ?? 0}`),
        el("span", { class: "muted" }, ` ${signedText(income[id] ?? 0)}`),
      ),
    ),
  );
}

/** `against`: how the chosen army would do against each of them. */
export function coming(
  story: StoryPack,
  act: RealmAct,
  against: ((chapter: ChapterDef) => string) | null,
): HTMLElement {
  const def = act.realm;
  const text = (key: string) => storyText(story.texts, key);
  const chapters = def.columns.flatMap((id) => act.chapters.find((one) => one.id === id) ?? []);
  return fold(
    "realm-coming",
    el("summary", {}, t("realm.coming")),
    ...chapters.map((chapter) => {
      const { id, battle, boss } = chapter;
      return el(
        "p",
        {},
        el("strong", {}, `${text(`chapter.${id}`)}: `),
        unitsText(
          story,
          battle.defender.squads.map(({ unit }) => unit),
        ),
        ...(boss ? [" ", t("realm.boss")] : []),
        ...(against ? [" ", el("span", { class: "muted" }, against(chapter))] : []),
      );
    }),
    el("p", { class: "muted" }, t("realm.comingAdvice")),
  );
}
