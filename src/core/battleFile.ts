// A battle that somebody passes on as a file: a save with the way to it, so `npm run replay` reads it as well. Whoever opens it
// watches the same battle, because the rules make the same out of the same commands.
import { apply } from "./apply.ts";
import type { BattleState } from "./battle/state.ts";
import type { Command } from "./commands.ts";
import type { Rules } from "./rules.ts";
import { type Replay, readSave, type Save, type SaveError, toSave } from "./save.ts";
import type { FactionId, GameState } from "./state.ts";

export type Recording = {
  /** The person whose side it is seen from plays it, and the AI the other one. */
  readonly state: GameState;
  readonly commands: readonly Command[];
  readonly end: BattleState;
  /** Id of the map, for its look. */
  readonly place: string | undefined;
};

/** `older`: under the rules of this version it goes another way. */
export type RecordingError = SaveError | "older";
export type ReadRecording =
  | { readonly ok: true; readonly recording: Recording }
  | { readonly ok: false; readonly reason: RecordingError };

/** More than any battle has: a file can say anything. */
const MOST = 5000;

export const toRecording = (
  rules: Rules,
  now: GameState,
  way: Replay,
  place?: string,
): Save & { readonly place?: string } => ({
  ...toSave(rules, now, way),
  ...(place !== undefined && { place }),
});

/** `value` comes from a file, so nothing about it is certain: the whole battle is played once. */
export function readRecording(rules: Rules, value: unknown): ReadRecording {
  const read = readSave(rules, value);
  if (!read.ok) return read;
  const { state: last, replay } = read.save;
  if (last.world || !last.battle) return { ok: false, reason: "noSave" };
  // Left out by `readSave` when the file is from before the last change of what a battle consists of
  if (!replay) return { ok: false, reason: "older" };
  const begin = readSave(rules, toSave(rules, replay.from, null));
  const { commands } = replay;
  if (!begin.ok || !begin.save.state.battle || !Array.isArray(commands) || commands.length > MOST)
    return { ok: false, reason: "damaged" };
  const { state } = begin.save;
  const end = playAll(rules, state, commands);
  if (!end || JSON.stringify(end) !== JSON.stringify(last.battle)) return { ok: false, reason: "older" };
  const viewer = viewerOf(state);
  const controllers = Object.fromEntries(
    Object.keys(state.controllers).map((one) => [one, one === viewer ? "human" : "ai"] as const),
  );
  const { place } = value as { readonly place?: unknown };
  const recording = { state: { ...state, controllers }, commands, end };
  return { ok: true, recording: { ...recording, place: typeof place === "string" ? place : undefined } };
}

/** Null: a command is not allowed, or is none at all. */
function playAll(rules: Rules, begin: GameState, commands: readonly Command[]): BattleState | null {
  try {
    let state = begin;
    for (const command of commands) {
      const result = apply(rules, state, command);
      if (!result.ok) return null;
      state = result.state;
    }
    return state.battle;
  } catch {
    return null;
  }
}

/** Where two people have played on one device, it is the side that attacks. */
function viewerOf({ battle, controllers }: GameState): FactionId | undefined {
  const { attacker, defender } = battle?.sides ?? {};
  return [attacker, defender].find((side) => side !== undefined && controllers[side] === "human") ?? attacker;
}

/** Says the next command of a recording, as long as everything has gone as in it. */
export function createPrompter(commands: readonly Command[]) {
  const same = commands.map((command) => JSON.stringify(command));
  /** What has happened so far. */
  let played: readonly string[] = [];
  return {
    /** As a session tells it (`onStep`). */
    step(command: Command | null, back = 1) {
      played = command ? [...played, JSON.stringify(command)] : played.slice(0, -back);
    },
    /** Null: somebody has gone another way, or it is over. */
    next: (): Command | null =>
      played.every((one, index) => one === same[index]) ? (commands[played.length] ?? null) : null,
  };
}
