// A game over the network (ARCHITECTURE §5.1). The server only keeps a log of what both sides have sent; every browser
// plays that log from the start with its own rules, and so both arrive at the same state. What the other side sends is
// checked like a command of the player: whatever is not allowed is skipped, on both sides alike.
import { activeFaction, apply, legalCommands, revealsNothing } from "../core/apply.ts";
import { foresee } from "../core/battle/foresee.ts";
import type { BattleCommand, Command, GameEvent } from "../core/commands.ts";
import type { Rules } from "../core/rules.ts";
import { type Save, toSave } from "../core/save.ts";
import type { FactionId, GameState } from "../core/state.ts";
import { eventsFor, viewFor } from "../core/visibility.ts";
import type { Session, SessionUpdate, SessionView } from "./session.ts";

/** As the server hands it out: `data` can be anything. */
export type LogEntry = { readonly seat: number; readonly data: unknown };

/** What a player sends: some commands, and a number by which the others see whether they arrived at the same state. */
export type Turn = {
  readonly commands: readonly Command[];
  readonly print: string;
  /** Version of the program that has played it. */
  readonly release: string;
};

/** `stale`: the log has gone on, look first. `offline`: try again later. */
export type Posted = "ok" | "stale" | "offline";

export type OnlineGame = {
  readonly rules: Rules;
  readonly release: string;
  /** Before the first entry of the log. */
  readonly state: GameState;
  /** Whose seat is which. */
  readonly factions: readonly [FactionId, FactionId];
  readonly me: number;
  readonly log: readonly LogEntry[];
  /** Kept by somebody after the entry before `at`, for versions that no longer get there by themselves. */
  readonly kept: { readonly state: GameState; readonly at: number } | null;
  /** Adds an entry at the end, if it is the one with the number `at`. */
  readonly post: (
    at: number,
    turn: Turn,
    after: { readonly save: Save; readonly next: number; readonly over: boolean },
  ) => Promise<Posted>;
  /** Asks for the entries from a number on. They come through `receive`. */
  readonly fetch: (from: number) => Promise<void>;
  /** Before trying again. */
  readonly pause: () => Promise<void>;
  /** This page can no longer follow, because the game was played on elsewhere, or by another version. */
  readonly onLost: () => void;
  readonly onError: (error: unknown) => void;
};

export type OnlineSession = Session & {
  /** Entries from the number `from` on. Those already known are left out. */
  readonly receive: (from: number, entries: readonly LogEntry[]) => void;
  /** How many entries this browser knows. */
  readonly known: () => number;
};

/** Null: this version cannot arrive where the game is. */
export function onlineSession(game: OnlineGame): OnlineSession | null {
  const { rules, release, factions, me, log } = game;
  const viewer = factions[me];
  if (viewer === undefined) throw new Error(`No seat ${me}`);
  const caughtUp = catchUp(game);
  if (!caughtUp) return null;
  let { state, at: known } = caughtUp;
  const listeners = new Set<(update: SessionUpdate) => void>();
  /** Commands that nobody else has heard of yet: they can be taken back. */
  let held: readonly Command[] = [];
  let before: readonly GameState[] = [];
  /** Turns that the server does not have yet, the oldest first. */
  let outbox: readonly { readonly turn: Turn; readonly state: GameState }[] = [];
  let posting = false;
  let started = false;
  let closed = false;
  let lost = false;

  const view = (): SessionView => {
    const seen = viewFor(rules, state, viewer);
    return {
      ...{ viewer, state: seen, active: activeFaction(state) },
      ...{ legal: legalCommands(rules, seen, viewer), attitudes: {}, standIn: false },
      canUndo: before.length > 0,
      canRestart: false,
    };
  };
  const tell = (update: SessionUpdate) => {
    for (const listener of [...listeners]) listener(update);
  };
  const accept = (after: GameState, all: readonly GameEvent[]) => {
    const events = eventsFor(rules, state, all, viewer);
    state = after;
    tell({ events, view: view() });
  };

  const lose = () => {
    if (!lost && !closed) game.onLost();
    lost = true;
  };

  const flush = async () => {
    if (posting) return;
    posting = true;
    try {
      // Also after `close`: whoever leaves right after a move has made it all the same
      while (!lost) {
        const [first] = outbox;
        if (!first) return;
        const next = factions.indexOf(activeFaction(first.state) ?? "");
        const after = {
          ...{ save: toSave(rules, first.state, null), next },
          over: Boolean(first.state.battle?.winner),
        };
        const at = known;
        const posted = await game.post(at, first.turn, after);
        // The news may have brought it back before the answer came
        if (posted === "ok" && known === at) receive(at, [{ seat: me, data: first.turn }]);
        if (posted === "stale") await game.fetch(known);
        // Nothing new, and still refused: looking again at once would not help
        if (posted === "offline" || (posted === "stale" && known === at)) await game.pause();
      }
    } catch (error) {
      if (!closed) game.onError(error);
    } finally {
      posting = false;
    }
  };

  const receive = (from: number, entries: readonly LogEntry[]) => {
    if (lost) return;
    for (const entry of entries.slice(Math.max(0, known - from))) {
      if (entry.seat === me) {
        const [first, ...others] = outbox;
        // Another tab or another device of the same person
        if (!first || textOf(first.turn) !== textOf(entry.data)) return lose();
        outbox = others;
        known++;
        continue;
      }
      const played = follow(rules, release, state, factions[entry.seat], entry.data);
      if (played === "lost") return lose();
      known++;
      for (const step of played ?? []) accept(step.state, step.events);
    }
  };

  return {
    view,
    receive,
    known: () => known,
    preview(command) {
      if (activeFaction(state) !== viewer) return { ok: false, reason: "notYourTurn" };
      return foresee(rules, viewFor(rules, state, viewer), command);
    },
    async send(command) {
      // Never inside the call, as in local.ts
      await null;
      if (closed) throw new Error("The session is closed");
      const active = activeFaction(state);
      if (active !== null && active !== viewer) return { ok: false, reason: "notYourTurn" };
      const result = apply(rules, state, command);
      if (!result.ok) return result;
      held = [...held, command];
      const mine = activeFaction(result.state) === viewer;
      before =
        mine && revealsNothing(eventsFor(rules, state, result.events, viewer)) ? [...before, state] : [];
      if (before.length === 0) {
        const turn = { commands: held, print: printOf(result.state), release };
        outbox = [...outbox, { turn, state: result.state }];
        held = [];
      }
      accept(result.state, result.events);
      void flush();
      return { ok: true };
    },
    async undo() {
      await null;
      if (closed) throw new Error("The session is closed");
      const last = before.at(-1);
      if (!last) return false;
      state = last;
      before = before.slice(0, -1);
      held = held.slice(0, -1);
      tell({ events: [], view: view(), undone: { updates: 1, turn: false } });
      return true;
    },
    // The other side has seen it
    restart: async () => false,
    // Nobody plays for the other one
    quick: async () => false,
    finishTurn: async () => false,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    start() {
      if (started) return;
      started = true;
      // What the other side has done since is played, not just there
      receive(known, log.slice(known));
    },
    close() {
      closed = true;
      listeners.clear();
    },
  };
}

/** The state after the last entry of the player: what came later is for `start`. */
function catchUp({ rules, release, state: first, factions, me, log, kept }: OnlineGame) {
  const own = log.findLastIndex(({ seat }) => seat === me) + 1;
  const from = (begin: GameState, at: number) => {
    let state = begin;
    for (const [index, { seat, data }] of log.entries()) {
      if (index < at) continue;
      const played = follow(rules, release, state, factions[seat], data);
      if (played === "lost") return null;
      // Checked to the end, because only then is it certain that this version can go on
      if (index < own) state = played?.at(-1)?.state ?? state;
      else return restWorks(state, index) ? { state, at: index } : null;
    }
    return { state, at: Math.max(at, own) };
  };
  const restWorks = (begin: GameState, at: number) => {
    let state = begin;
    for (const { seat, data } of log.slice(at)) {
      const played = follow(rules, release, state, factions[seat], data);
      if (played === "lost") return false;
      state = played?.at(-1)?.state ?? state;
    }
    return true;
  };
  return from(first, 0) ?? (kept && kept.at <= log.length ? from(kept.state, kept.at) : null);
}

type Step = { readonly state: GameState; readonly events: readonly GameEvent[] };

/**
 * What an entry does. Null: nothing, because it was not allowed. "lost": it was played by another version, and there it
 * was allowed or led somewhere else.
 */
function follow(
  rules: Rules,
  release: string,
  begin: GameState,
  faction: FactionId | undefined,
  data: unknown,
): readonly Step[] | null | "lost" {
  const { commands, print, release: other } = (data ?? {}) as { [Key in keyof Turn]?: unknown };
  const refused = typeof other === "string" && other !== release ? "lost" : null;
  if (!Array.isArray(commands) || commands.length === 0 || faction === undefined) return refused;
  const steps: Step[] = [];
  let state = begin;
  for (const wished of commands) {
    const text = textOf(wished);
    // The own one instead of theirs: nothing gets in that does not belong there
    const command = legalCommands(rules, state, faction).find((one) => textOf(one) === text);
    const result = command && apply(rules, state, command as BattleCommand);
    if (!result?.ok) return refused;
    state = result.state;
    steps.push({ state, events: result.events });
  }
  return printOf(state) === print ? steps : refused;
}

/** The same for the same content, in whatever order it was written. */
const textOf = (value: unknown): string =>
  JSON.stringify(value, (_, inner: unknown) =>
    typeof inner === "object" && inner !== null && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => (a < b ? -1 : 1)))
      : inner,
  ) ?? "";

function printOf({ battle, random }: GameState): string {
  let print = 0;
  for (const letter of textOf([battle, random])) print = (Math.imul(print, 31) + letter.charCodeAt(0)) >>> 0;
  return print.toString(36);
}
