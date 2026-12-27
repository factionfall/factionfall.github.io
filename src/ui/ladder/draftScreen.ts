// Two armies are chosen in turn: what the other one has, and below that the own choice, always of whoever's turn it is.
import type { Slot } from "../../core/ladderCustom.ts";
import { type Draft, type Seat, seatOf } from "../../core/ladderDraft.ts";
import { unitsOf } from "../../core/ladderFree.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { LadderDef, StoryPack } from "../../story/types.ts";
import { unitName } from "../battle/names.ts";
import { button } from "../button.ts";
import { el } from "../el.ts";
import { amountsText } from "../world/worldEventText.ts";
import type { UnitPicture } from "../world/worldInfo.ts";
import { armyBuilder } from "./freeArmy.ts";

export function draftScreen(
  story: StoryPack,
  def: LadderDef,
  draft: Draft,
  picture: UnitPicture,
  on: {
    /** Null: enough. */
    readonly onTake: (slot: Slot | null) => void;
    readonly onRedraw: () => void;
    /** Null: nothing has been taken yet. */
    readonly onUndo: (() => void) | null;
    readonly onLeave: () => void;
  },
): HTMLElement {
  const seat = seatOf(story, def, draft) ?? 0;
  const rival: Seat = seat === 0 ? 1 : 0;
  const nameOf = (one: Seat) => storyText(story.texts, `faction.${draft.factions[one]}`);
  const own = draft.factions[seat];
  const army = draft.armies[seat];
  return el(
    "div",
    { class: "setup-screen" },
    el(
      "header",
      { class: "setup-header" },
      button(t("free.back"), on.onLeave),
      el("h1", { attrs: { role: "status" } }, t("draft.turn", { faction: nameOf(seat) })),
      ...(on.onUndo ? [button(t("draft.undo"), on.onUndo)] : []),
      ...(army.length > 0 ? [button(t("draft.enough"), () => on.onTake(null))] : []),
    ),
    el(
      "p",
      { class: "muted" },
      t("draft.order", { limit: def.limit, budget: amountsText(story, def.custom?.budget ?? {}) }),
    ),
    el(
      "section",
      {},
      el("h2", {}, t("draft.rivals", { faction: nameOf(rival) })),
      rivals(story, def, draft, rival, picture),
    ),
    ...armyBuilder(
      story,
      def,
      { own, army },
      picture,
      (next) => (next.length > army.length ? on.onTake(next.at(-1) ?? null) : on.onRedraw()),
      true,
    ),
  );
}

function rivals(
  story: StoryPack,
  def: LadderDef,
  { factions, armies }: Draft,
  seat: Seat,
  picture: UnitPicture,
): HTMLElement {
  const faction = factions[seat];
  const units = unitsOf(story, def, faction, { id: "", squads: armies[seat] });
  if (units.length === 0) return el("p", { class: "muted" }, t("draft.nobody"));
  return el(
    "ul",
    { class: "foes" },
    ...units.map((unit) =>
      el(
        "li",
        {},
        ...[picture(unit, faction)].flatMap((canvas) => canvas ?? []),
        el("span", {}, unitName(story, unit)),
      ),
    ),
  );
}
