// Which day it is where the player is. Counted in days since 1970, so that yesterday is one less, whatever the clocks do.
const DAY = 86_400_000;

export const dayOf = (now: Date): number =>
  Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY);

export const today = (): number => dayOf(new Date());

const STEPS = [
  ["day", DAY],
  ["hour", 3_600_000],
  ["minute", 60_000],
] as const;

/** "vor 2 Stunden", "gestern". Clocks differ a little between devices: nothing lies in the future. */
export function agoText(then: number, now: number, language: string): string {
  const passed = Math.max(0, now - then);
  const [unit, length] = STEPS.find(([, step]) => passed >= step) ?? ["minute", 60_000];
  const format = new Intl.RelativeTimeFormat(language, { numeric: "auto" });
  return format.format(-Math.floor(passed / length) || 0, unit);
}

/** "26. Dezember 2026" */
export const dateText = (day: number, language: string): string =>
  new Intl.DateTimeFormat(language, { dateStyle: "long", timeZone: "UTC" }).format(new Date(day * DAY));

/** "Mo" */
export const weekdayText = (day: number, language: string): string =>
  new Intl.DateTimeFormat(language, { weekday: "short", timeZone: "UTC" }).format(new Date(day * DAY));

/** "2026-12-26", for an address. */
export const dayCode = (day: number): string => new Date(day * DAY).toISOString().slice(0, 10);

/** Null: that is no day. */
export function dayFrom(code: string): number | null {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(code) ? Date.parse(`${code}T00:00:00Z`) : Number.NaN;
  // Some browsers make the 2nd of March out of the 30th of February
  return Number.isNaN(time) || dayCode(time / DAY) !== code ? null : time / DAY;
}
