// What happened in a battle, turn by turn, for the report at its end. Listens to the updates like everyone else.
import type { BattleState } from "../core/battle/state.ts";
import { type BattleEvent, battleEvents } from "../core/commands.ts";
import type { SessionUpdate, SessionView } from "./session.ts";

export type PlayedTurn = {
  readonly before: BattleState;
  readonly after: BattleState;
  /** Without what belongs to the turn after it. */
  readonly events: readonly BattleEvent[];
};

export type History = {
  readonly add: (update: SessionUpdate) => void;
  /** All that are over. */
  readonly turns: () => readonly PlayedTurn[];
};

export function createHistory({ state }: SessionView): History {
  const turns: PlayedTurn[] = [];
  let before = state.battle;
  /** One entry for each command of the turn so far. */
  let commands: readonly (readonly BattleEvent[])[] = [];
  /** How all of this was before each update that was not taken back. */
  const past: (() => void)[] = [];
  const remember = () => {
    const [turn, sofar, over] = [before, commands, turns.length];
    past.push(() => {
      [before, commands] = [turn, sofar];
      turns.length = over;
    });
  };
  return {
    turns: () => turns,
    add({ events: all, undone, view }) {
      const events = battleEvents(all);
      const { battle } = view.state;
      if (!before || !battle) return;
      if (undone) {
        const [first] = past.splice(-undone.updates);
        first?.();
        return;
      }
      remember();
      if (events.length === 0) return;
      commands = [...commands, events];
      const end = events.findIndex(({ type }) => type === "turnStarted" || type === "battleEnded");
      if (end < 0) return;
      const own = [...commands.slice(0, -1).flat(), ...events.slice(0, end)];
      turns.push({ before, after: battle, events: own.filter(({ type }) => type !== "roundStarted") });
      before = battle;
      commands = [];
    },
  };
}
