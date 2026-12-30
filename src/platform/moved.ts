// The game was called Herotactics and had another address until 1.3.0. A browser keeps what it stores for each address
// on its own, so the page that is left there sends everything along in the link: `#moved=<settings>&to=<address>`.
// The same link goes through the clipboard to another browser or device, and on an iPhone from Safari into the installed
// game, which keeps its storage apart (D137).
import { readSetting, SETTINGS, type Setting, writeSetting } from "./settings.ts";

export type Brought = {
  readonly settings: readonly (readonly [Setting, string])[];
  /** Where somebody wanted to go, as a hash, or empty. */
  readonly to: string;
};

/** They belong to a server, and the old address was none. */
const NOT_TAKEN: readonly Setting[] = ["password", "serverKey"];
/** What somebody has played for. Everything else is chosen again in a moment. */
const PLAYED: readonly Setting[] = [
  ...(["ladder", "chronicle", "victories", "badges", "puzzles", "riddles"] as const),
  ...(["onslaught", "daily", "bench", "campaign", "versus"] as const),
];

/** Nor do they say anything on another device. */
const LEFT_HERE: readonly Setting[] = [...NOT_TAKEN, "install", "meter"];

export const hasPlayed = (): boolean => PLAYED.some((name) => readSetting(name) !== null);

/** A link to `page` with everything that is stored here. */
export function linkWith(page: string): string {
  const settings = SETTINGS.flatMap((name) => {
    const value = LEFT_HERE.includes(name) ? null : readSetting(name);
    return value === null ? [] : [[name, value] as const];
  });
  return `${page}#${new URLSearchParams({ moved: JSON.stringify(Object.fromEntries(settings)) })}`;
}

/** Out of a text that somebody has pasted, whatever a messenger has put around the link. Null: there is none in it. */
export function broughtIn(text: string): Brought | null {
  const [found] = /#moved=\S+/.exec(text) ?? [];
  const brought = found === undefined ? null : broughtFrom(found);
  return brought && brought.settings.length > 0 ? brought : null;
}

/** Null: this link brings nothing. Anybody can write one, so nothing about it is certain. */
export function broughtFrom(hash: string): Brought | null {
  const params = new URLSearchParams(hash.slice(1));
  let sent: unknown;
  try {
    sent = JSON.parse(params.get("moved") ?? "null");
  } catch {
    return null;
  }
  if (typeof sent !== "object" || sent === null || Array.isArray(sent)) return null;
  const values = new Map<string, unknown>(Object.entries(sent));
  const settings = SETTINGS.flatMap((name) => {
    const value = values.get(name);
    return typeof value === "string" && !NOT_TAKEN.includes(name) ? [[name, value] as const] : [];
  });
  const to = params.get("to") ?? "";
  return { settings, to: to.startsWith("#") ? to : "" };
}

/** Taking it would replace something that was played here. */
export const clashes = ({ settings }: Brought): boolean =>
  settings.some(([name, value]) => {
    const here = readSetting(name);
    return PLAYED.includes(name) && here !== null && here !== value;
  });

export function take({ settings }: Brought): void {
  for (const [name, value] of settings) writeSetting(name, value);
}
