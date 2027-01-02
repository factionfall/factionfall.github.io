// Small settings in localStorage. Losing them is harmless; saves will not be kept here (ARCHITECTURE §8).
const PREFIX = "factionfall-";
// The name of the game until 1.3.0
const OLD_PREFIX = "herotactics-";

export const SETTINGS = [
  "language",
  "speed",
  "opponent",
  "rivals",
  "clock",
  "meter",
  "moved",
  "ladder",
  "chronicle",
  "free",
  "daily",
  "onslaught",
  "victories",
  "badges",
  "puzzles",
  "riddles",
  "tutorial",
  "bench",
  "campaign",
  "sound",
  "music",
  "soundVolume",
  "musicVolume",
  "above",
  "detail",
  "menuSize",
  "stage",
  "prelude",
  "donate",
  "install",
  "player",
  "versus",
  "playerName",
  "password",
  "serverKey",
] as const;
export type Setting = (typeof SETTINGS)[number];

// Browsers can forbid storage, and then the mere access throws
export function readSetting(name: Setting): string | null {
  try {
    return localStorage.getItem(PREFIX + name);
  } catch {
    return null;
  }
}

export function writeSetting(name: Setting, value: string): void {
  try {
    localStorage.setItem(PREFIX + name, value);
  } catch {
    // Applies until the page is closed
  }
}

/** A server of somebody's own keeps its address, so there everything is still stored under the old name. */
export function adoptOldNames(): void {
  try {
    for (const name of SETTINGS) {
      const old = localStorage.getItem(OLD_PREFIX + name);
      if (old === null) continue;
      if (localStorage.getItem(PREFIX + name) === null) localStorage.setItem(PREFIX + name, old);
      localStorage.removeItem(OLD_PREFIX + name);
    }
  } catch {
    // No storage, nothing to adopt
  }
}

/** Percent, 100 = as the story asks for it. */
export function chosenVolume(name: "soundVolume" | "musicVolume"): number {
  const stored = readSetting(name);
  const volume = stored === null || stored === "" ? Number.NaN : Number(stored);
  return Number.isSafeInteger(volume) && volume >= 0 && volume <= 200 ? volume : 100;
}

/** How much the picture in three dimensions may cost. */
export function chosenDetail(): "auto" | "rich" | "plain" {
  const stored = readSetting("detail");
  return stored === "rich" || stored === "plain" ? stored : "auto";
}

export const MENU_SIZES = [70, 80, 90, 100, 115, 130] as const;
export type MenuSize = (typeof MENU_SIZES)[number];

/** Percent. Null: as it suits the device. */
export const chosenMenuSize = (): MenuSize | null =>
  MENU_SIZES.find((size) => String(size) === readSetting("menuSize")) ?? null;

const SPEEDS = [0, 0.5, 1, 2] as const;
export type Speed = (typeof SPEEDS)[number];

/** How fast figures move, 0 = not at all: as chosen, or else what the device asks for. */
export function chosenSpeed(): Speed {
  const stored = readSetting("speed");
  const chosen = SPEEDS.find((speed) => String(speed) === stored);
  if (chosen !== undefined) return chosen;
  return matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1;
}
