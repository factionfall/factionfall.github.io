// Before a free battle: who against whom, how many, where, and who plays the other side.
import type { DailyResult } from "../../core/ladderDaily.ts";
import type { FreeChoice } from "../../core/ladderFree.ts";
import { ordersOf } from "../../core/ladderOrders.ts";
import { DIFFICULTIES } from "../../core/state.ts";
import { t } from "../../i18n/i18n.ts";
import type { LadderDef, StoryPack } from "../../story/types.ts";
import { opponentName } from "../battle/setupScreen.ts";
import { button } from "../button.ts";
import { choiceCards } from "../choiceCards.ts";
import { el } from "../el.ts";
import { ladderHash } from "../route.ts";
import type { UnitPicture } from "../world/worldInfo.ts";
import { resultText } from "./battleSheet.ts";
import { freeArmy } from "./freeArmy.ts";
import { factionCards, lawCards, placeCards, sizeCards } from "./freeCards.ts";
import { orderCards } from "./orderCards.ts";

/** Out of the way of the ladder, but easy to find. Nothing if the story has no free battles. */
export const freeLink = (def: LadderDef, href: string): HTMLElement[] =>
  def.free ? [el("a", { class: "button", attrs: { href } }, t("free.title"))] : [];

/** `onChange`: draws it anew, because one answer changes the others. */
export function freeSetup(
  story: StoryPack,
  def: LadderDef,
  {
    choice,
    last,
  }: {
    readonly choice: FreeChoice;
    /** Of the battle just played, if somebody else could play it too. */
    readonly last: { readonly result: DailyResult; readonly share: HTMLElement | null } | null;
  },
  picture: UnitPicture,
  {
    onChange,
    onStart,
    onSame,
  }: {
    readonly onChange: (choice: FreeChoice) => void;
    readonly onStart: () => void;
    /** The last one again, with the same ground and the same luck. */
    readonly onSame: () => void;
  },
): HTMLElement {
  const drafts = choice.inTurn && choice.size === def.custom?.id;
  // Drawn once for each question: a picture can only be in one place
  const factions = () => factionCards(story, def, choice, picture);
  const opponents = ([...DIFFICULTIES, "human"] as const).map((value) => ({
    value,
    title: opponentName(story, value),
    text: t(`opponentInfo.${value}`),
  }));
  return el(
    "form",
    {
      class: "setup-screen",
      on: {
        submit: (event) => {
          event.preventDefault();
          onStart();
        },
      },
    },
    el(
      "header",
      { class: "setup-header" },
      el("a", { class: "button", attrs: { href: ladderHash(story.id, def.id) } }, t("ladder.back")),
      el("h1", {}, t("free.title")),
      el(
        "button",
        { class: "button primary", attrs: { type: "submit" } },
        t(drafts ? "draft.start" : "setup.start"),
      ),
    ),
    ...(last
      ? [
          el(
            "div",
            { class: "lesson", attrs: { role: "status" } },
            el("p", {}, el("strong", {}, `${t("free.last")} ${resultText(last.result)}`)),
            ...(last.share ? [el("p", {}, t("challenge.hint")), last.share] : []),
            button(t("free.sameAgain"), onSame),
          ),
        ]
      : []),
    el("p", {}, t("free.info")),
    choiceCards("own", t("ladder.faction"), factions(), choice.own, (own) =>
      // Whoever takes over the other side leaves their own to it
      onChange({ ...choice, own, other: own === choice.other ? choice.own : choice.other }),
    ),
    choiceCards(
      "other",
      t("free.other"),
      factions().filter(({ value }) => value !== choice.own),
      choice.other,
      (other) => onChange({ ...choice, other }),
    ),
    sizeCards(story, def, choice, (id) => onChange({ ...choice, size: id })),
    ...freeArmy(story, def, choice, picture, onChange),
    ...(def.orders
      ? orderCards(story, ordersOf(story, choice.own), choice.order, (order) =>
          onChange({ ...choice, order }),
        )
      : []),
    placeCards(story, def, choice.place, (place) => onChange({ ...choice, place })),
    ...lawCards(story, def, choice.law, (law) => {
      const { law: _, ...rest } = choice;
      onChange(law ? { ...rest, law } : rest);
    }),
    choiceCards("opponent", t("setup.opponent"), opponents, choice.opponent, (opponent) =>
      onChange({ ...choice, opponent }),
    ),
  );
}
