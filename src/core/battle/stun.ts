// Losing a turn (GAME_DESIGN §6). It begins and ends as always, so poison, reloading and the ground go on: only what the squad
// would do itself is lost. Never two turns in a row, and nobody who is steady.
import type { BattleEvent, RuleError } from "../commands.ts";
import { type Rules, unitDef } from "../rules.ts";
import { type BattleState, changeSquad, type Squad, type SquadId } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

export function stun(rules: Rules, battle: BattleState, squad: Squad, target: Squad): Step | RuleError {
  if (unitDef(rules, target.unit).steady) return "steady";
  // Not yet lost, or only just: two who take turns could keep somebody out of the whole battle
  if (target.stun) return "noEffect";
  return {
    battle: changeSquad(battle, target.id, { stun: "coming" }),
    events: [{ type: "squadStunned", squad: squad.id, target: target.id }],
  };
}

/** Its turn has begun, `before` is from the moment before. Null: it can act. */
export function loseTurn(battle: BattleState, { id, stun: before }: Pick<Squad, "id" | "stun">): Step | null {
  if (before !== "coming") return null;
  return {
    battle: changeSquad(battle, id, { stun: "over", acted: true }),
    events: [{ type: "turnLost", squad: id }],
  };
}

/** For the display: the same from the event. */
export const afterLosing = (battle: BattleState, id: SquadId): BattleState =>
  changeSquad(battle, id, { stun: "over" });
