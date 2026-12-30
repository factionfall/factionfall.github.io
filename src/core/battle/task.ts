// What else decides a battle, besides routing everybody (GAME_DESIGN §6): each battle has one task at most, and both sides know it.
import { hexKey } from "../hex.ts";
import { isCaptain } from "./captain.ts";
import { type BattleState, findSquad, isStanding, otherSide, type Side, type Squad } from "./state.ts";

/** The id of whoever is escorted where they come with an army that has ids of its own (boards). */
export const GUEST = "guest";

export const isEscorted = ({ task }: Pick<BattleState, "task">, { id }: Pick<Squad, "id">): boolean =>
  task?.kind === "escort" && task.squad === id;

/** Whether it has what its side is to fetch. */
export const isBearer = ({ task }: Pick<BattleState, "task">, { id }: Pick<Squad, "id">): boolean =>
  task?.kind === "fetch" && task.bearer === id;

/** Whether the battle is lost as soon as this squad falls. */
export const isVital = (battle: Pick<BattleState, "task" | "captains">, squad: Squad): boolean =>
  isCaptain(battle, squad) || isEscorted(battle, squad);

/** Who has fulfilled the task, or gained from its failure. Null while it is open. */
export function taskWinner(battle: BattleState): Side | null {
  const { task, round } = battle;
  switch (task?.kind) {
    case undefined:
      return null;
    case "escort": {
      const guest = findSquad(battle, task.squad);
      if (!guest || !isStanding(guest)) return otherSide(task.side);
      return task.to.includes(hexKey(guest.hex)) ? task.side : null;
    }
    case "hold":
      return round > task.rounds ? task.side : null;
    case "fetch": {
      const bearer = task.bearer === null ? undefined : findSquad(battle, task.bearer);
      return bearer && isStanding(bearer) && task.to.includes(hexKey(bearer.hex)) ? task.side : null;
    }
    case "raze":
      return task.at.some((key) => battle.obstacles[key] === undefined) ? task.side : null;
  }
}
