// The questions before a battle outside of a ladder that both one alone and two over the network have to answer.
import { type FreeChoice, freeLaws, placesFor, sizeOf, unitsOf } from "../../core/ladderFree.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { LadderDef, StoryPack } from "../../story/types.ts";
import { type Card, choiceCards } from "../choiceCards.ts";
import { crestOf } from "../crest.ts";
import { amountsText } from "../world/worldEventText.ts";
import type { UnitPicture } from "../world/worldInfo.ts";
import { placeInfo } from "./placeInfo.ts";

/** With pictures of those who would come. */
export function factionCards(
  story: StoryPack,
  def: LadderDef,
  choice: Pick<FreeChoice, "size" | "army">,
  picture: UnitPicture,
): Card<string>[] {
  const size = sizeOf(def, choice);
  return Object.keys(def.armies).map((faction) => ({
    value: faction,
    ...crestOf(story.look.theme, faction),
    title: storyText(story.texts, `faction.${faction}`),
    text: storyText(story.texts, `faction.${faction}.intro`),
    pictures: size ? unitsOf(story, def, faction, size).flatMap((unit) => picture(unit, faction) ?? []) : [],
  }));
}

export function sizeCards(
  story: StoryPack,
  def: LadderDef,
  { own, size }: Pick<FreeChoice, "own" | "size">,
  onChoose: (size: string) => void,
): HTMLElement {
  const title = (id: string) => storyText(story.texts, `free.${id}`);
  const { free = [], custom } = def;
  return choiceCards(
    "size",
    t("free.size"),
    [
      ...free.map((one) => ({
        value: one.id,
        title: title(one.id),
        text: t("free.sizeInfo", { count: unitsOf(story, def, own, one).length }),
      })),
      ...(custom
        ? [
            {
              value: custom.id,
              title: title(custom.id),
              text: t("free.customInfo", { budget: amountsText(story, custom.budget) }),
            },
          ]
        : []),
    ],
    size,
    onChoose,
  );
}

export const placeCards = (
  story: StoryPack,
  def: LadderDef,
  { place: chosen, opponent }: Pick<FreeChoice, "place" | "opponent">,
  onChoose: (place: string) => void,
): HTMLElement =>
  choiceCards(
    "place",
    t("free.place"),
    placesFor(story, def, opponent).map((place) => ({
      value: place,
      title: storyText(story.texts, `map.${place}`),
      text: [
        ...(story.boards?.some(({ id }) => id === place) ? [t("free.placeInfo")] : []),
        ...placeInfo(story, place),
      ].join(". "),
    })),
    chosen,
    onChoose,
  );

/** Nothing if there are none. An empty choice is none. */
export function lawCards(
  story: StoryPack,
  def: LadderDef,
  chosen: string | undefined,
  onChoose: (law: string) => void,
): HTMLElement[] {
  const laws = freeLaws(story, def);
  if (laws.length === 0) return [];
  const cards = laws.map(({ id }) => ({
    value: id,
    title: storyText(story.texts, `law.${id}`),
    text: storyText(story.texts, `law.${id}.info`),
  }));
  const none = { value: "", title: t("law.none"), text: t("law.noneText") };
  return [choiceCards("law", t("law.title"), [none, ...cards], chosen ?? "", onChoose)];
}
