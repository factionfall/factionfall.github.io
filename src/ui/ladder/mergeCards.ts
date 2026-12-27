// In the camp of a ladder: two squads become one. Tick two, see what they can be, pay.
import type { LadderSquad, LadderState } from "../../core/ladder.ts";
import { formsOf, fusionsOf, mergersOf, openMerges } from "../../core/ladderMerge.ts";
import { unitDef } from "../../core/rules.ts";
import { language, t } from "../../i18n/i18n.ts";
import type { LadderDef, StoryPack } from "../../story/types.ts";
import { unitName } from "../battle/names.ts";
import { tickCards } from "../choiceCards.ts";
import { el } from "../el.ts";
import { fold, reveal } from "../fold.ts";
import { amountsText } from "../world/worldEventText.ts";
import type { UnitPicture } from "../world/worldInfo.ts";
import { calledText, levelText, priced, talentsOf, talentText, unitCard } from "./unitCards.ts";

export type OnMerge = (ids: readonly string[], unit: string) => void;

/** Nothing if nobody ever merges here. Who becomes what is there before anybody can: it is something to work towards. */
export function mergeSection(
  story: StoryPack,
  def: LadderDef,
  state: LadderState,
  victories: number,
  picture: UnitPicture,
  onMerge: OnMerge,
): HTMLElement[] {
  const open = openMerges(def, state, victories);
  if (open.length === 0) return [];
  const squads = mergersOf(story, def, state, victories);
  return [
    fold(
      "talents merge",
      el("summary", { class: "button" }, t("ladder.mergeOpen")),
      el(
        "div",
        {},
        el("p", {}, t("ladder.mergeInfo")),
        fold(
          "ways merge-ways",
          el("summary", {}, t("ladder.mergeWays")),
          waysList(story, def, state, victories),
        ),
        ...(squads.length > 0
          ? chooser(story, def, state, victories, squads, picture, onMerge)
          : [el("p", { class: "muted" }, t("ladder.mergeNobody"))]),
      ),
    ),
  ];
}

/** Two to tick, and below what they can become. */
function chooser(
  story: StoryPack,
  def: LadderDef,
  state: LadderState,
  victories: number,
  squads: readonly LadderSquad[],
  picture: UnitPicture,
  onMerge: OnMerge,
): HTMLElement[] {
  const cards = squads.map((squad) => {
    const { id, unit, level } = squad;
    const talents = talentsOf(story, unit);
    const text = [
      ...(talents.length > 0 ? [t("ladder.talents", { talents: talents.join(", ") })] : []),
      ...(level ? [levelText(def, level)] : []),
    ].join(" · ");
    return { value: id, title: calledText(story, def, state, squad), text };
  });
  const outcome = el("div", { class: "city-cards", attrs: { "aria-live": "polite" } });
  const show = (ids: readonly string[]) => {
    const fusions = fusionsOf(story, def, state, victories, ids);
    const hint = ids.length === 2 ? "ladder.mergeSame" : "ladder.mergeTwo";
    outcome.replaceChildren(
      ...(fusions.length === 0 ? [el("p", { class: "muted" }, t(hint))] : []),
      ...fusions.map(({ unit, cost }) => {
        // Only where there is a choice between several forms of the same
        const talent = unitDef(story, unit).talent && talentText(story, unit);
        const name = unitName(story, unit);
        const label = talent
          ? t("ladder.mergeLabel", { unit: name, talent })
          : t("ladder.mergeInto", { unit: name });
        const pay = priced(story, state, cost, t("ladder.merge"), label, () => onMerge(ids, unit));
        return unitCard(story, unit, state.faction, picture, {
          more: talent ? [el("span", {}, t("ladder.talents", { talents: talent }))] : [],
          below: [pay],
        });
      }),
    );
  };
  show([]);
  return [
    tickCards("merge", t("ladder.mergeWho"), cards, [], (ids) => {
      show(ids);
      // Below all the cards, where nobody would look for it
      if (ids.length === 2) reveal(outcome, "nearest");
    }),
    outcome,
  ];
}

/** One line for each way, those that are still to come included. */
function waysList(story: StoryPack, def: LadderDef, state: LadderState, victories: number): HTMLElement {
  const open = openMerges(def, state, victories);
  const nameOf = (role: number) => unitName(story, def.armies[state.faction]?.[role] ?? "");
  const listOf = (type: "conjunction" | "disjunction", roles: readonly number[]) =>
    new Intl.ListFormat(language(), { type }).format(roles.map(nameOf));
  const lines = (def.merges ?? []).map((merge) => {
    const [unit = ""] = formsOf(story, def, state.faction, merge);
    const values = {
      unit: unitName(story, unit),
      cost: amountsText(story, merge.cost),
      rank:
        merge.from > 1
          ? t("ladder.mergeRank", { rank: "★".repeat(merge.from - 1) })
          : t("ladder.mergeRankFirst"),
    };
    const text = merge.with
      ? t("ladder.mergeWay", { ...values, who: listOf("disjunction", merge.with) })
      : merge.of.length === 2
        ? t("ladder.mergeWayBoth", { ...values, who: listOf("conjunction", merge.of) })
        : t("ladder.mergeWayAny", values);
    const later = !open.includes(merge) && merge.battle;
    return el(
      "li",
      { class: open.includes(merge) ? "" : "muted" },
      text + (later ? ` · ${t("ladder.mergeFrom", { battle: later })}` : ""),
    );
  });
  return el("ul", {}, ...lines);
}
