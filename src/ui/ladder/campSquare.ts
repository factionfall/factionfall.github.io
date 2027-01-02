// The camp as a place: the army stands on its square, and whoever taps somebody gets to them. Around it the houses in which there is
// something to get. Everything here is in the menu as well.

import type { LadderState } from "../../core/ladder.ts";
import { canImprove, type Offers } from "../../core/ladderOffers.ts";
import { t } from "../../i18n/i18n.ts";
import type { Spot } from "../../story/town.ts";
import type { LadderDef, StoryPack } from "../../story/types.ts";
import { button } from "../button.ts";
import { placed } from "../campaign/realm/town/spots.ts";
import type { TownPictures } from "../campaign/realm/town/townView.ts";
import { el } from "../el.ts";
import type { UnitPicture } from "../world/worldInfo.ts";
import { CALLS, type CampPage } from "./campMenu.ts";
import { calledText } from "./unitCards.ts";

/** Two rows, those behind between those in front. */
const ROWS = [
  { most: 5, y: 84, from: 32, step: 9 },
  { most: 5, y: 66, from: 36.5, step: 9 },
] as const;

export function spotsOf(count: number): readonly Spot[] {
  return Array.from({ length: count }, (_, index): Spot => {
    const [front, back] = ROWS;
    const row = index < front.most ? front : back;
    const inRow = row === front ? Math.min(count, front.most) : Math.min(count - front.most, back.most);
    const at = index < front.most ? index : index - front.most;
    // In the middle, however many they are
    return [50 + (at - (inRow - 1) / 2) * row.step, row.y];
  });
}

/** Nothing where the story has no houses for it. */
export function campSquare(
  story: StoryPack,
  def: LadderDef,
  state: LadderState,
  offers: Offers,
  pictures: TownPictures | null,
  picture: UnitPicture,
  on: { readonly onPage: (page: CampPage) => void; readonly onSquad: (id: string) => void },
): HTMLElement[] {
  const camp = pictures?.look.camp;
  if (!pictures || !camp) return [];
  const house = (page: "recruit" | "gear", structure: string, at: Spot): HTMLElement[] => {
    const name = t(`camp.${page}`);
    const drawn = pictures.building(structure, state.faction);
    if (!drawn) return [];
    const element = button("", () => on.onPage(page), "house built");
    // The menu has a button with this name already
    element.setAttribute("aria-hidden", "true");
    element.tabIndex = -1;
    element.append(drawn);
    const tag = el(
      "span",
      { class: "town-tag built", attrs: { "aria-hidden": "true" }, on: { click: () => element.click() } },
      name,
      ...(CALLS[page](offers) > 0 ? [el("i", { class: "calls" })] : []),
    );
    return [placed(element, at), placed(tag, at)];
  };
  const monument = pictures.monument(state.faction);
  const spots = spotsOf(state.squads.length);
  const soldiers = state.squads.flatMap((squad, index) => {
    const face = picture(squad.unit, state.faction);
    if (!face) return [];
    const one = button("", () => on.onSquad(squad.id), "soldier");
    one.setAttribute("aria-label", calledText(story, def, state, squad));
    one.style.setProperty("--wait", `${-0.37 * index}s`);
    one.append(face, ...(canImprove(story, def, state, squad) ? [el("i", { class: "rises" }, "▲")] : []));
    return [placed(one, spots[index] ?? [50, 84])];
  });
  const scene = el(
    "div",
    { class: "town-scene" },
    pictures.ground(camp.terrain),
    ...(monument ? [placed(el("span", { class: "house monument" }, monument), [50, 40])] : []),
    ...house("recruit", camp.recruit, [14, 62]),
    ...house("gear", camp.gear, [86, 62]),
    ...soldiers,
  );
  const colour = story.look.theme.factions[state.faction]?.colour;
  return [el("section", { class: "camp-square", ...(colour && { vars: { "--faction": colour } }) }, scene)];
}
