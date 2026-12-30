// What every scene of the title screen is made of. Half a stage is seen on phones up to about 5, whoever waits outside
// stands at 9.
import type { PuffDef } from "../../../src/story/effect.ts";
import type { ActorDef, SkitCue } from "../../../src/story/skit.ts";

export type Rest = Omit<SkitCue, "at" | "who">;
export const OUT = 9;

export const unit = (id: string, at: number, more: Partial<ActorDef> = {}): ActorDef => ({
  ...{ unit: id, faction: id.slice(0, id.indexOf(".")), at },
  ...more,
});
/** Cues of one figure, by their time. */
export const does = (who: string, ...cues: readonly (readonly [number, Rest])[]): SkitCue[] =>
  cues.map(([at, rest]) => ({ at, who, ...rest }));
export const run = (to: number, lasts: number): Rest => ({ to, lasts, clip: "Running_A" });
export const walk = (to: number, lasts: number): Rest => ({ to, lasts });
/** Heavy feet. */
export const stamps = (who: string, from: number, times: number, every: number, shakes: number): SkitCue[] =>
  Array.from({ length: times }, (_, index) => ({ at: from + index * every, who, shakes, puff: "step" }));
/** Out of the sky, with a little jump at the end. */
export const drops = (who: string, at: number, shakes = 0.3): SkitCue[] =>
  does(
    who,
    [at, { enters: true, high: 0, lasts: 420 }],
    [at + 420, { hop: 0.35, lasts: 260, shakes, puff: "step" }],
  );
export const falls: Rest = { clip: "Death_A", stays: true };
export const getsUp: Rest = { clip: "Death_A", part: [1, 0] };
export const cheers: Rest = { clip: "Cheer" };
/** On four legs or two short ones: a way in so many jumps. */
export const bounds = (
  who: string,
  at: number,
  to: number,
  lasts: number,
  jumps: number,
  hop: number,
): SkitCue[] => [
  { at, who, to, lasts },
  ...Array.from({ length: jumps }, (_, index) => ({
    ...{ at: at + (index * lasts) / jumps, who, hop, lasts: lasts / jumps },
  })),
];
/** One takes the place of the other, as if it had moved. */
export const becomes = (at: number, before: string, after: string): SkitCue[] => [
  { at, who: before, leaves: true },
  { at, who: after, enters: true },
];
/** Out of a pot, or out of whoever stood beside it. */
export const cloud = (many: number): readonly PuffDef[] => [
  { many, colours: ["#d4d6dc", "#8c9098"], size: [0.5, 1.4], lasts: 1300, thick: 60, out: 0.8, up: 0.8 },
];
