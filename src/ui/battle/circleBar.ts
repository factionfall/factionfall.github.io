// Where a battle is about a circle, about the captains or a task: what it is about, and how many points each side has or how its captain is. Also how much
// courage a side has gathered. Always in sight, because with it
// a battle can be over although everybody still stands.
import { circlesOf } from "../../core/battle/goal.ts";
import { blowsLeft } from "../../core/battle/hew.ts";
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
  const vital = (battle: BattleState, id: SquadId, sign: string) => {
    const squad = findSquad(battle, id);
    const colour = squad && story.look.theme.factions[battle.sides[squad.side]]?.colour;
    const text = squad ? `${sign} ${fullName(story, squad)} ${squad.health}` : "";
    return el("span", { vars: colour ? { "--faction": colour } : {} }, text);
  };
  const task = (battle: BattleState): Node[] => {
    if (!battle.task) return [];
    if (battle.task.kind === "escort")
      return [el("strong", {}, t("battle.escort")), vital(battle, battle.task.squad, "⚑")];
    const { side } = battle.task;
    const colour = story.look.theme.factions[battle.sides[side]]?.colour;
    const name = storyText(story.texts, `faction.${battle.sides[side]}`);
    if (battle.task.kind === "fetch") {
      const { thing, bearer } = battle.task;
      const values = { side: name, obstacle: storyText(story.texts, `obstacle.${thing}`) };
      return [
        el("strong", { vars: colour ? { "--faction": colour } : {} }, t("battle.fetch", values)),
        bearer === null ? el("span", {}, t("battle.fetchFree")) : vital(battle, bearer, "⚑"),
      ];
    }
    if (battle.task.kind === "raze") {
      const left = battle.task.at.map((key) => {
        const id = battle.obstacles[key];
        return id === undefined ? 0 : blowsLeft(story, id);
      });
      return [
        el("strong", { vars: colour ? { "--faction": colour } : {} }, t("battle.raze", { side: name })),
        el("span", {}, t("battle.razeLeft", { blows: Math.min(...left) })),
      ];
    }
    const { rounds } = battle.task;
    const values = { side: name, rounds };
    return [
      el("strong", { vars: colour ? { "--faction": colour } : {} }, t("battle.hold", values)),
      el("span", {}, t("battle.holdRound", { round: Math.min(battle.round, rounds), rounds })),
    ];
  };
  return {
    element,
    update(battle) {
      const { captains } = battle;
      const now = task(battle);
      const spirits = [...courage(battle, "attacker"), ...courage(battle, "defender")];
      element.hidden = !battle.goal && !captains && now.length === 0 && spirits.length === 0;
      element.replaceChildren(...now, ...spirits);
      if (captains)
        element.prepend(
          el("strong", {}, t("battle.captains")),
          vital(battle, captains.ids.attacker, "♛"),
          vital(battle, captains.ids.defender, "♛"),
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
