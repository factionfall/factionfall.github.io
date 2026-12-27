// Who has become whom: the ancestors of somebody who has merged, and the ways to merge as pictures.
import type { Ancestor, LadderSquad, LadderState } from "../../core/ladder.ts";
import { formsOf, openMerges } from "../../core/ladderMerge.ts";
import { language, t } from "../../i18n/i18n.ts";
import type { LadderDef, LadderMergeDef, StoryPack } from "../../story/types.ts";
import { unitName } from "../battle/names.ts";
import { el } from "../el.ts";
import { amountsText } from "../world/worldEventText.ts";
import type { UnitPicture } from "../world/worldInfo.ts";
import { calledText } from "./unitCards.ts";

/** Nothing for whoever is still what they were. */
export function familyTree(
  story: StoryPack,
  def: LadderDef,
  state: LadderState,
  squad: LadderSquad,
  picture: UnitPicture,
): HTMLElement[] {
  if (!squad.from) return [];
  const branch = (one: Ancestor): HTMLElement =>
    el(
      "li",
      {},
      el(
        "div",
        { class: "ancestor" },
        ...[picture(one.unit, state.faction)].flatMap((canvas) => canvas ?? []),
        el("span", {}, calledText(story, def, state, one)),
      ),
      ...(one.from ? [el("ul", {}, ...one.from.map(branch))] : []),
    );
  return [
    el(
      "section",
      { class: "family" },
      el("h2", {}, t("army.family")),
      el("ul", {}, ...squad.from.map(branch)),
    ),
  ];
}

/** One way to merge, ready to be shown: the unit it leads to, and who becomes it as pictures and in words. */
export type ShownWay = {
  readonly unit: string;
  readonly parts: readonly HTMLElement[];
  readonly later: boolean;
};

/** All of them, those that are still to come included. */
export function shownWays(
  story: StoryPack,
  def: LadderDef,
  state: LadderState,
  victories: number,
  picture: UnitPicture,
): readonly ShownWay[] {
  const open = openMerges(def, state, victories);
  const first = (role: number) => def.armies[state.faction]?.[role] ?? "";
  const portraits = (units: readonly string[]) => units.flatMap((unit) => picture(unit, state.faction) ?? []);
  const sign = (text: string) => el("span", { class: "way-sign", attrs: { "aria-hidden": "true" } }, text);
  /** One of these with anybody, exactly these two, or any two. */
  const who = (merge: LadderMergeDef): Node[] => {
    if (merge.with) return [...portraits(merge.with.map(first)), sign("+ ?")];
    if (merge.of.length > 2) return [sign("? + ?")];
    const [one = 0, other = 0] = merge.of;
    return [...portraits([first(one)]), sign("+"), ...portraits([first(other)])];
  };
  return (def.merges ?? []).map((merge) => {
    const [unit = ""] = formsOf(story, def, state.faction, merge);
    const later = !open.includes(merge) && merge.battle;
    return {
      unit,
      later: Boolean(later),
      parts: [
        el("div", { class: "way-who" }, ...who(merge), sign("→"), ...portraits([unit])),
        el("span", {}, wayText(story, def, state, merge, unitName(story, unit))),
        ...(later ? [el("span", {}, t("ladder.mergeFrom", { battle: later }))] : []),
      ],
    };
  });
}

/** One row for each way. */
export function mergeWays(...around: Parameters<typeof shownWays>): HTMLElement {
  const rows = shownWays(...around).map(({ parts, later }) =>
    el("li", { class: later ? "way muted" : "way" }, ...parts),
  );
  return el("ul", { class: "way-list" }, ...rows);
}

/** The same in words: for whoever cannot tell the pictures apart, with ranks and price. */
function wayText(
  story: StoryPack,
  def: LadderDef,
  { faction }: LadderState,
  merge: LadderMergeDef,
  unit: string,
): string {
  const listOf = (type: "conjunction" | "disjunction", roles: readonly number[]) =>
    new Intl.ListFormat(language(), { type }).format(
      roles.map((role) => unitName(story, def.armies[faction]?.[role] ?? "")),
    );
  const rank =
    merge.from > 1 ? t("ladder.mergeRank", { rank: "★".repeat(merge.from - 1) }) : t("ladder.mergeRankFirst");
  const values = { unit, cost: amountsText(story, merge.cost), rank };
  if (merge.with) return t("ladder.mergeWay", { ...values, who: listOf("disjunction", merge.with) });
  return merge.of.length === 2
    ? t("ladder.mergeWayBoth", { ...values, who: listOf("conjunction", merge.of) })
    : t("ladder.mergeWayAny", values);
}
