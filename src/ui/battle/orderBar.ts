// Who acts when: the rest of this round and the whole next one. Tapping a squad shows its values.
import { isCaptain } from "../../core/battle/captain.ts";
import { mightOf } from "../../core/battle/might.ts";
import { isBackwards, turnQueue } from "../../core/battle/order.ts";
import type { BattleState, Side, Squad } from "../../core/battle/state.ts";
import { isBearer, isEscorted, isVital } from "../../core/battle/task.ts";
import type { Hex } from "../../core/hex.ts";
import { kindOf, unitDef } from "../../core/rules.ts";
import { t } from "../../i18n/i18n.ts";
import type { StoryPack } from "../../story/types.ts";
import { el } from "../el.ts";
import { unitName } from "./names.ts";
import { changeText } from "./squadText.ts";

export type OrderBar = { readonly element: HTMLElement; readonly update: (battle: BattleState) => void };

/** A picture of a unit on a side, null if there is none: then it is known by its letters. */
export type Portraits = (unit: string, side: Side) => HTMLCanvasElement | null;

export function orderBar(
  story: StoryPack,
  letters: ReadonlyMap<string, string>,
  portraits: Portraits,
  onInspect: (hex: Hex) => void,
): OrderBar {
  const element = el("ol", { class: "order-bar", attrs: { "aria-label": t("battle.order") } });

  const chip = (battle: BattleState, squad: Squad, active: boolean, stunned = false) => {
    const { health, tier = 0 } = unitDef(story, squad.unit);
    const leads = isVital(battle, squad) || isBearer(battle, squad);
    const values = t("squad.health", { health: squad.health, most: health });
    const might = changeText(mightOf(story, battle, squad));
    const name = [
      unitName(story, squad.unit),
      values,
      ...(might ? [t("squad.might", { change: might })] : []),
      ...(active ? [t("battle.active")] : []),
      ...(isCaptain(battle, squad) ? [t("squad.captain")] : []),
      ...(isEscorted(battle, squad) ? [t("squad.guest")] : []),
      ...(isBearer(battle, squad) ? [t("squad.bearer")] : []),
      ...(stunned ? [t("squad.stunned")] : []),
    ].join(", ");
    const colour = story.look.theme.factions[battle.sides[squad.side]]?.colour;
    return el(
      "li",
      {},
      el(
        "button",
        {
          class: `order-chip ${squad.side}${active ? " active" : ""}${leads ? " captain" : ""}${stunned ? " stunned" : ""}`,
          vars: colour ? { "--faction": colour } : {},
          attrs: {
            type: "button",
            "aria-label": name,
            title: name,
            ...(leads && { "data-sign": isCaptain(battle, squad) ? "♛" : "⚑" }),
            ...(tier > 0 && { "data-stars": "✦".repeat(tier) }),
          },
          on: { click: () => onInspect(squad.hex) },
        },
        portraits(kindOf(squad.unit), squad.side) ?? el("strong", {}, letters.get(kindOf(squad.unit)) ?? "?"),
        el("span", {}, String(squad.health)),
        ...(might ? [el("b", { class: `might${might.startsWith("+") ? "" : " less"}` }, might)] : []),
      ),
    );
  };

  return {
    element,
    update(battle) {
      const { current, next: later } = turnQueue(story, battle);
      // A puzzle is over by then
      const next = battle.deadline === battle.round ? [] : later;
      // Only the turn that is lost, not the one after it
      const loses = (squad: Squad, later: boolean) =>
        squad.stun === "coming" && later !== current.some(({ id }) => id === squad.id);
      const turned = isBackwards(story, battle.obstacles);
      element.replaceChildren(
        ...(turned ? [el("li", { class: "order-round" }, t("battle.orderTurned"))] : []),
        ...current.map((squad) => chip(battle, squad, squad.id === battle.active, loses(squad, false))),
        ...(next.length > 0
          ? [el("li", { class: "order-round" }, t("battle.round", { round: battle.round + 1 }))]
          : []),
        ...next.map((squad) => chip(battle, squad, false, loses(squad, true))),
      );
    },
  };
}
