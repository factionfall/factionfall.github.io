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
