// What the map of an act says in words: names, prices, reasons, and what a morning brought.
import type { Found } from "../../../core/realm/march.ts";
import type { News } from "../../../core/realm/round.ts";
import type { Chance, Refusal } from "../../../core/realm/settle.ts";
import type { Settlement } from "../../../core/realm/state.ts";
import { storyText, t } from "../../../i18n/i18n.ts";
import type { Amounts, StoryPack } from "../../../story/types.ts";
import { unitName } from "../../battle/names.ts";
import { amountsText } from "../../world/worldEventText.ts";

/** From half steps: "3½". */
export const stepsText = (halves: number): string =>
  `${halves === 1 ? "" : Math.floor(halves / 2)}${halves % 2 === 1 ? "½" : ""}`;

/** "build, hire". */
export const chancesText = (chances: readonly Chance[]): string =>
  chances.map((one) => t(`realm.chance.${one}`)).join(", ");

export const settlementName = (
  story: StoryPack,
  { id, faction }: Pick<Settlement, "id" | "faction">,
): string => storyText(story.texts, id.startsWith("new-") ? `settlement.new.${faction}` : `settlement.${id}`);

/** "6 timber, 2 ore". */
export const priceText = (story: StoryPack, amounts: Amounts): string => amountsText(story, amounts);

export const refusalText = (refusal: Refusal): string => t(`realm.refusal.${refusal}`);

/** "3 × swordsman, crossbow". */
export function unitsText(story: StoryPack, units: readonly string[]): string {
  const counts = new Map<string, number>();
  for (const unit of units) counts.set(unit, (counts.get(unit) ?? 0) + 1);
  return [...counts]
    .map(([unit, count]) => (count > 1 ? `${count} × ${unitName(story, unit)}` : unitName(story, unit)))
    .join(", ");
}

/** How a battle would probably go: `percent` of the enemy's strength. */
export const oddsText = (percent: number): string =>
  t(
    percent >= 140
      ? "realm.odds.easy"
      : percent >= 95
        ? "realm.odds.good"
        : percent >= 70
          ? "realm.odds.hard"
          : "realm.odds.bad",
  );

export function newsText(story: StoryPack, settlements: readonly Settlement[], news: News): string {
  const text = (key: string) => storyText(story.texts, key);
  switch (news.type) {
    case "income":
      return t("realm.news.income", { amounts: amountsText(story, news.amounts) });
    case "built": {
      const home = settlements.find(({ id }) => id === news.settlement);
      const settlement = home ? settlementName(story, home) : "";
      return t("realm.news.built", { settlement, structure: text(`structure.${news.structure}`) });
    }
    case "raid":
      return t(news.held ? "realm.news.raidHeld" : "realm.news.raid", { place: text(`place.${news.place}`) });
    case "due":
      return t("realm.news.due");
  }
}

export function foundText(story: StoryPack, { place, gain }: Found): string {
  const name = storyText(story.texts, `place.${place}`);
  return Object.keys(gain).length > 0
    ? t("realm.news.found", { place: name, amounts: amountsText(story, gain) })
    : t("realm.news.taken", { place: name });
}
