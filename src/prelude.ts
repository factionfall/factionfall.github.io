// When a scene is played before a battle: about once in ten battles, but nobody can tell in which. Drawing it anew each
// time would sometimes show two in a row and sometimes none for fifty battles, so the distance to the next one is drawn.
import { readSetting, writeSetting } from "./platform/settings.ts";
import type { PreludeDef } from "./story/skit.ts";
import type { StoryPack } from "./story/types.ts";
import { nextSkit } from "./view3d/skit.ts";

/** Battles from one scene to the next: 5 to 15, on average 10. */
const APART = { least: 5, most: 15 };
/** Whoever has never seen one shall not wait that long. */
const FIRST = 3;

/** `left`: battles until the next one. `seen`: ids, the last one at the end. */
export type Waiting = { readonly left: number; readonly seen: readonly string[] };

export function readWaiting(text: string | null, luck: number): Waiting {
  try {
    const { left, seen } = JSON.parse(text ?? "null") ?? {};
    if (Number.isInteger(left) && Array.isArray(seen))
      return { left: Math.min(left, APART.most), seen: seen.filter((id) => typeof id === "string") };
  } catch {
    // Begins anew
  }
  return { left: 1 + Math.floor(luck * FIRST), seen: [] };
}

/** Nobody who fights is there by chance as well. */
export function fitting(
  preludes: readonly PreludeDef[],
  { seen }: Waiting,
  fighting: readonly string[],
  luck: number,
): PreludeDef | null {
  const strangers = preludes.filter(({ cast }) =>
    Object.values(cast).every(({ faction }) => faction === undefined || !fighting.includes(faction)),
  );
  const known = seen.flatMap((id) => strangers.find((one) => one.id === id) ?? []);
  return nextSkit(strangers, known, luck);
}

export function afterwards({ seen }: Waiting, id: string, all: number, luck: number): Waiting {
  const next = [...seen.filter((other) => other !== id), id];
  return {
    left: APART.least + Math.floor(luck * (APART.most - APART.least + 1)),
    // After all of them it begins again, but not with the last one
    seen: next.length >= all ? [id] : next,
  };
}

/** Counts this battle. Null: none this time. `shown` has to be called if it was really played, otherwise it is still due. */
export function duePrelude(
  story: StoryPack,
  fighting: readonly string[],
): { readonly skit: PreludeDef; readonly shown: () => void } | null {
  const { preludes = [] } = story.look.models ?? {};
  if (preludes.length === 0) return null;
  const before = readWaiting(readSetting("prelude"), Math.random());
  const waiting = { ...before, left: Math.max(0, before.left - 1) };
  const keep = (next: Waiting) => writeSetting("prelude", JSON.stringify(next));
  keep(waiting);
  const skit = waiting.left > 0 ? null : fitting(preludes, waiting, fighting, Math.random());
  return skit && { skit, shown: () => keep(afterwards(waiting, skit.id, preludes.length, Math.random())) };
}
