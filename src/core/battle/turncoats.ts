// Squads who change sides in the middle of a battle (GAME_DESIGN §6): announced by the story, never by chance.
import type { BattleEvent } from "../commands.ts";
import { type BattleState, isStanding, otherSide } from "./state.ts";

type Turned = Extract<BattleEvent, { type: "squadsTurned" }>;

/** At the beginning of a round. Whoever has fallen by then stays where they are. */
export function turnCoats(battle: BattleState): {
  readonly battle: BattleState;
  readonly events: readonly BattleEvent[];
} {
  const { turncoats, round, squads } = battle;
  if (turncoats?.round !== round) return { battle, events: [] };
  const turned = squads.filter((squad) => turncoats.squads.includes(squad.id) && isStanding(squad));
  const [first] = turned;
  if (!first) return { battle, events: [] };
  const event: Turned = {
    type: "squadsTurned",
    squads: turned.map(({ id }) => id),
    side: otherSide(first.side),
  };
  return { battle: afterTurning(battle, event), events: [event] };
}

export const afterTurning = (battle: BattleState, { squads, side }: Turned): BattleState => ({
  ...battle,
  squads: battle.squads.map((squad) => (squads.includes(squad.id) ? { ...squad, side } : squad)),
});
