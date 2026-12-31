// Whom the AI trains when it plays for a person (GAME_DESIGN §6): everybody in turn, and each in what they have least of. Not part of
// the search: it leaves the turn as it is.
import { type BattleState, findSquad, type Squad } from "../../core/battle/state.ts";
import { trainedOf, traineesOf, trainingsNow } from "../../core/battle/training.ts";
import type { BattleCommand } from "../../core/commands.ts";
import type { Rules } from "../../core/rules.ts";

export function trainingNow(rules: Rules, battle: BattleState): BattleCommand | null {
  const squad = findSquad(battle, battle.active);
  const [first, ...others] = squad ? traineesOf(battle, squad) : [];
  if (!squad || !first) return null;
  const { trainings } = battle;
  const learned = (one: Squad) => (trainings ? trainedOf(trainings, one) : 0);
  const target = others.reduce((least, one) => (learned(one) < learned(least) ? one : least), first);
  const all = trainingsNow(rules);
  const growth = all[learned(target) % all.length];
  return growth ? { type: "trainSquad", squad: squad.id, target: target.id, growth: growth.id } : null;
}
