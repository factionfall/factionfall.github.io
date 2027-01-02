// What there is besides the army, sorted by what somebody is after: another battle, or something to puzzle over and to learn.
import { t } from "../../i18n/i18n.ts";
import type { LadderDef, StoryPack } from "../../story/types.ts";
import { bookLink } from "../bookScreen.ts";
import { el } from "../el.ts";
import { practiceLink, puzzlesLink, tutorialLink } from "../practiceScreen.ts";
import { riddleLink } from "../riddleScreen.ts";
import { freeHash } from "../route.ts";
import { watchLink } from "../watchScreen.ts";
import { dailyLink } from "./dailyScreen.ts";
import { freeLink } from "./freeSetup.ts";
import { onslaughtLink } from "./onslaughtScreen.ts";

export const otherWays = (story: StoryPack, def: LadderDef): HTMLElement[] => [
  group(t("camp.others"), [
    ...dailyLink(story, def),
    ...freeLink(def, freeHash(story.id, def.id)),
    ...onslaughtLink(story, def),
    watchLink(story),
  ]),
  group(t("camp.learn"), [
    ...riddleLink(story),
    ...puzzlesLink(story),
    ...tutorialLink(story),
    ...practiceLink(story),
    bookLink(story),
  ]),
];

const group = (title: string, links: readonly HTMLElement[]) =>
  el("section", {}, el("h2", {}, title), el("div", { class: "camp-ways" }, ...links));
