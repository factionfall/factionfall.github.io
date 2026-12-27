// Talks to the server that has delivered this page, if it was one of ours (server/, ARCHITECTURE §5.1). On GitHub Pages
// there is none, and nothing here asks for anything.
import { readSetting, writeSetting } from "./settings.ts";

/** As the server describes a game. `setup` comes from another player and can be anything. */
export type GameInfo = {
  readonly id: string;
  readonly setup: unknown;
  /** One while it waits for a second player. `left`: has taken the game off their list. */
  readonly seats: readonly { readonly name: string; readonly left: boolean }[];
  /** The own seat, -1 for none. */
  readonly me: number;
  /** Entries in the log. */
  readonly length: number;
  /** The seat it waits for, -1 if nobody has said so yet. */
  readonly next: number;
  readonly over: boolean;
  /** Milliseconds since 1970. */
  readonly updated: number;
};

export type FullGame = {
  readonly game: GameInfo;
  readonly seed: number;
  readonly from: number;
  readonly entries: readonly { readonly seat: number; readonly data: unknown }[];
  /** How the game stood after the entry before `stateAt`. Only when asked from the start. */
  readonly state?: unknown;
  readonly stateAt?: number;
};

/** `offline`: the server did not answer, or not in its right mind. The others are its own words. */
export type Refused =
  | "offline"
  | "password"
  | "tries"
  | "unknown"
  | "full"
  | "stale"
  | "tooMany"
  | "notSaved"
  | "busy"
  | "broken"
  // Only for the settings
  | "notHere"
  | "needsPassword"
  | "address"
  | "games";
export type Answer<Body> =
  { readonly ok: true; readonly body: Body } | { readonly ok: false; readonly reason: Refused };

const REASONS: readonly Refused[] = [
  "password",
  "tries",
  "unknown",
  "full",
  "stale",
  "tooMany",
  "notSaved",
  "busy",
  "broken",
  "notHere",
  "needsPassword",
  "address",
  "games",
];

/** What whoever runs the server decides about it (server/settings.go). */
export type ServerSettings = {
  /** Who gets an answer at all. */
  readonly reach: "home" | "internet";
  /** Empty: none. */
  readonly password: string;
  /** For the internet: names or whole addresses, several with commas. */
  readonly address: string;
  readonly games: number;
  readonly perPlayer: number;
};
export type ServerState = {
  readonly settings: ServerSettings;
  /** Where others reach it, the best one first. */
  readonly addresses: readonly string[];
  /** Games there now, and how many of them are over. */
  readonly count: number;
  readonly over: number;
  /** A password nobody would guess. */
  readonly suggestion: string;
};

/** The server marks the page (server/site.go), so that nobody has to ask a website that is none. */
export const hasServer = (): boolean => document.querySelector('meta[name="herotactics-server"]') !== null;

const KEY = /^[0-9a-f]{32}$/;
/** Also here, because a browser may forbid storage. */
let key: string | null = null;

/** Who this browser is for the server. Whoever has it is the same person. */
export function playerKey(): string {
  key ??= readSetting("player");
  if (!key || !KEY.test(key)) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    becomePlayer([...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join(""));
  }
  return key ?? "";
}

/** The same person as on another device. False if that is no key. */
export function becomePlayer(next: string): boolean {
  if (!KEY.test(next)) return false;
  key = next;
  writeSetting("player", next);
  return true;
}

export async function ask<Body>(
  method: "GET" | "POST" | "PUT" | "DELETE",
  path: string,
  {
    body,
    signal,
    owner,
  }: { readonly body?: unknown; readonly signal?: AbortSignal; readonly owner?: string } = {},
): Promise<Answer<Body>> {
  // By hand, because phones that are a few years old do not know `AbortSignal.any`
  const gone = new AbortController();
  const stop = () => gone.abort();
  signal?.addEventListener("abort", stop);
  // A question for news stays open for 25 seconds, everything else is quick
  const timer = setTimeout(stop, 40_000);
  try {
    const response = await fetch(`./api/${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${playerKey()}`,
        // Headers know only a few letters
        "X-Password": encodeURIComponent(readSetting("password") ?? ""),
        ...(owner !== undefined && { "X-Server-Key": encodeURIComponent(owner) }),
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
      signal: gone.signal,
    });
    const content = await response.json();
    if (response.ok) return { ok: true, body: content };
    return { ok: false, reason: REASONS.find((reason) => reason === content?.error) ?? "offline" };
  } catch {
    return { ok: false, reason: "offline" };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}

type One = { readonly game: GameInfo };
type Many = { readonly games: readonly GameInfo[] };
const at = (id: string) => `games/${encodeURIComponent(id)}`;

export const server = {
  /** `addresses`: where others reach this computer. */
  about: () => ask<{ readonly addresses: readonly string[]; readonly password: boolean }>("GET", "server"),
  /** Without `rev` at once, otherwise as soon as something is different, or after a while. */
  games: (rev?: number, signal?: AbortSignal) =>
    ask<Many & { readonly rev: number }>("GET", rev === undefined ? "games" : `games?rev=${rev}`, {
      ...(signal && { signal }),
    }),
  open: () => ask<Many>("GET", "open"),
  create: (name: string, setup: unknown) => ask<One>("POST", "games", { body: { name, setup } }),
  read: (id: string, from = 0) => ask<FullGame>("GET", `${at(id)}?from=${from}`),
  join: (id: string, name: string, data: unknown) =>
    ask<One>("POST", `${at(id)}/join`, { body: { name, data } }),
  add: (
    id: string,
    entry: {
      readonly at: number;
      readonly data: unknown;
      readonly state: unknown;
      readonly next: number;
      readonly over: boolean;
    },
  ) => ask<One>("POST", `${at(id)}/entries`, { body: entry }),
  /** The same two once more, with the same armies. Whoever asks second gets the game that is there already. */
  rematch: (id: string) => ask<One>("POST", `${at(id)}/rematch`),
  leave: (id: string) => ask<unknown>("DELETE", at(id)),
  /** `owner`: the key that the window of the program shows. Only on the computer of the server. */
  settings: (owner: string) => ask<ServerState>("GET", "settings", { owner }),
  change: (owner: string, body: ServerSettings) => ask<ServerState>("PUT", "settings", { owner, body }),
};
