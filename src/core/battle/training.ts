// Between two people the weaker side hands out trainings (GAME_DESIGN §6): each makes one of its squads a little better for the rest
// of the battle. It costs no turn, and whoever wants to look first can do it later.
import type { GrowthDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { learnedOf, type Rules, trained, unitDef } from "../rules.ts";
import {
  type BattleState,
  findSquad,
  isStanding,
  type Squad,
  type SquadId,
  type Trainings,
} from "./state.ts";

/** Who can still be trained now, by the side whose turn it is. */
export const traineesOf = ({ trainings, squads }: BattleState, squad: Squad): readonly Squad[] =>
  trainings && trainings.left > 0 && trainings.side === squad.side
    ? squads.filter(
        (one) => one.side === squad.side && isStanding(one) && trainedOf(trainings, one) < trainings.each,
      )
    : [];

/** How many trainings somebody has had. Whoever is in such a battle has learned nothing else. */
export const trainedOf = ({ times }: Trainings, { unit }: Pick<Squad, "unit">): number =>
  Math.floor(learnedOf(unit) / times);

export const trainingsNow = (rules: Pick<Rules, "growths">): readonly GrowthDef[] => rules.growths ?? [];

export function train(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  id: SquadId,
  growth: string,
): { readonly battle: BattleState; readonly event: Trained } | RuleError {
  const target = traineesOf(battle, squad).find((one) => one.id === id);
  if (!target || !trainingsNow(rules).some((one) => one.id === growth)) return "noTarget";
  const unit = trained(target.unit, growth, battle.trainings?.times);
  const more = unitDef(rules, unit).health - unitDef(rules, target.unit).health;
  const event: Trained = {
    ...{ type: "squadTrained", squad: squad.id, target: id, growth },
    ...{ unit, health: Math.max(1, target.health + more) },
  };
  return { battle: afterTraining(battle, event), event };
}
type Trained = Extract<BattleEvent, { type: "squadTrained" }>;

/** Also for the display, which knows only the event. */
export function afterTraining(battle: BattleState, { target, unit, health }: Trained): BattleState {
  const { trainings } = battle;
  if (!trainings || !findSquad(battle, target)) return battle;
  return {
    ...battle,
    trainings: { ...trainings, left: trainings.left - 1 },
    squads: battle.squads.map((one) => (one.id === target ? { ...one, unit, health } : one)),
  };
}
