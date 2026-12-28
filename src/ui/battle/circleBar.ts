// Where a battle is about a circle, or about the captains: what it is about, and how many points each side has or how its captain is. Also how much
// courage a side has gathered. Always in sight, because with it
// a battle can be over although everybody still stands.
import { circlesOf } from "../../core/battle/goal.ts";
import { moraleOf } from "../../core/battle/morale.ts";
import { type BattleState, findSquad, type Side, type SquadId } from "../../core/battle/state.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { StoryPack } from "../../story/types.ts";
import { el } from "../el.ts";
import { fullName, type Names } from "./names.ts";

export function circleBar(story: StoryPack & Names): {
  readonly element: HTMLElement;
  readonly update: (battle: BattleState) => void;
} {
  const element = el("p", { class: "circle-bar" });
  const score = ({ sides, goal }: BattleState, side: Side) => {
    const faction = sides[side];
    const colour = story.look.theme.factions[faction]?.colour;
    const values = {
      side: storyText(story.texts, `faction.${faction}`),
      points: goal?.points[side] ?? 0,
    };
    return el("span", { vars: colour ? { "--faction": colour } : {} }, t("battle.circlePoints", values));
  };
  const courage = (battle: BattleState, side: Side) => {
    const morale = moraleOf(story, battle, side);
    if (!morale) return [];
    const faction = battle.sides[side];
    const colour = story.look.theme.factions[faction]?.colour;
    const full = morale.points >= morale.full;
    const values = { side: storyText(story.texts, `faction.${faction}`), ...morale };
    const text = t(full ? "battle.moraleFull" : "battle.morale", values);
    return [
      el("span", { vars: colour ? { "--faction": colour } : {} }, full ? el("strong", {}, text) : text),
    ];
  };
  const captain = (battle: BattleState, id: SquadId) => {
    const squad = findSquad(battle, id);
    const colour = squad && story.look.theme.factions[battle.sides[squad.side]]?.colour;
    const text = squad ? `♛ ${fullName(story, squad)} ${squad.health}` : "";
    return el("span", { vars: colour ? { "--faction": colour } : {} }, text);
  };
  return {
    element,
    update(battle) {
      const { captains } = battle;
      const spirits = [...courage(battle, "attacker"), ...courage(battle, "defender")];
      element.hidden = !battle.goal && !captains && spirits.length === 0;
      element.replaceChildren(...spirits);
      if (captains)
        element.prepend(
          el("strong", {}, t("battle.captains")),
          captain(battle, captains.ids.attacker),
          captain(battle, captains.ids.defender),
        );
      if (!battle.goal) return;
      element.prepend(
        el(
          "strong",
          {},
          t(circlesOf(battle).length > 1 ? "battle.circles" : "battle.circle", {
            needed: battle.goal.needed,
          }),
        ),
        score(battle, "attacker"),
        score(battle, "defender"),
      );
    },
  };
}
