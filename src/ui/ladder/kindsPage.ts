// Page of the camp: who becomes whom, in every faction. All fighters with their values, the talents on their way up, and what
// two of them become together. Only to look at: whoever wants to do it goes back to the army.
import type { LadderState } from "../../core/ladder.ts";
import { recruitRoles } from "../../core/ladderMerge.ts";
import { unitDef } from "../../core/rules.ts";
import { language, storyText, t } from "../../i18n/i18n.ts";
import type { LadderDef, StoryPack } from "../../story/types.ts";
import { unitName } from "../battle/names.ts";
import { button } from "../button.ts";
import { el } from "../el.ts";
import { fold } from "../fold.ts";
import type { UnitPicture } from "../world/worldInfo.ts";
import { shownWays } from "./familyTree.ts";
import { gains, talentText, unitCard } from "./unitCards.ts";

/** `faction`: whose fighters are shown, which need not be one's own. */
export function kindsPage(
  story: StoryPack,
  def: LadderDef,
  state: LadderState,
  faction: string,
  victories: number,
  picture: UnitPicture,
  onKinds: (faction: string | null) => void,
): HTMLElement[] {
  const peoples = Object.keys(def.armies).map((id) => {
    const entry = button(storyText(story.texts, `faction.${id}`), () => id !== faction && onKinds(id));
    if (id === faction) entry.setAttribute("aria-current", "true");
    return entry;
  });
  const ways = shownWays(story, def, { ...state, faction }, victories, picture);
  return [
    el(
      "nav",
      { class: "camp-ways kinds", attrs: { "aria-label": t("kinds.title") } },
      button(t("kinds.back"), () => onKinds(null)),
      ...peoples,
    ),
    el(
      "section",
      {},
      el("h2", {}, t("kinds.title")),
      el("p", {}, t("kinds.rise")),
      ...(ways.length > 0 ? [el("p", {}, t("kinds.merge"))] : []),
    ),
    section(t("kinds.recruits"), recruits(story, def, faction, picture)),
    ...(ways.length > 0
      ? [
          section(
            t("kinds.merged"),
            ways.map(({ unit, parts }) => unitCard(story, unit, faction, picture, { below: parts })),
          ),
        ]
      : []),
  ];
}

const section = (title: string, cards: readonly HTMLElement[]): HTMLElement =>
  el("section", {}, el("h2", {}, title), el("div", { class: "city-cards" }, ...cards));

function recruits(story: StoryPack, def: LadderDef, faction: string, picture: UnitPicture): HTMLElement[] {
  const army = def.armies[faction] ?? [];
  const roles = [...recruitRoles(def)].sort((one, other) => one - other);
  return roles.flatMap((role) => {
    const unit = army[role];
    if (unit === undefined) return [];
    // Of the ways that ask for somebody in particular: the others are open to everybody
    const masters = (def.merges ?? [])
      .filter((merge) => merge.with?.includes(role))
      .flatMap((merge) => army[merge.role] ?? [])
      .map((id) => unitName(story, id));
    const list = new Intl.ListFormat(language(), { type: "disjunction" }).format(masters);
    return [
      unitCard(story, unit, faction, picture, {
        below: [
          ...(masters.length > 0 ? [el("span", {}, t("kinds.leads", { units: list }))] : []),
          ...talents(story, unit),
        ],
      }),
    ];
  });
}

/** What can be chosen on the way up, folded: nine fighters with all their talents would be a wall of text. */
function talents(story: StoryPack, unit: string): HTMLElement[] {
  const next = unitDef(story, unit).evolves?.to ?? [];
  if (next.length === 0) return [];
  const item = (from: string, to: string): HTMLElement => {
    const after = unitDef(story, to).evolves?.to ?? [];
    return el(
      "li",
      {},
      el("strong", {}, talentText(story, to)),
      ` ${gains(story, from, to).filter(Boolean).join(" · ")}`,
      ...(after.length > 0 ? [el("ul", {}, ...after.map((one) => item(to, one)))] : []),
    );
  };
  return [
    fold(
      "kinds-talents",
      el("summary", {}, t("kinds.talents")),
      el("ul", {}, ...next.map((one) => item(unit, one))),
    ),
  ];
}
