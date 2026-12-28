// Short comic scenes without words that figures of a story play on the title screen or before a battle. Only for stories with models.
import type { EffectCue, PuffDef } from "./effect.ts";
import type { ThingDef } from "./model.ts";

// Places run from left to right, 0 is the middle. Up to 5 is seen on every screen, from 9 on nobody is seen
export type Side = "left" | "right" | "front" | "back";

export type ActorDef = {
  // One of them. A thing is an obstacle of the pack, or made for this scene
  readonly unit?: string;
  // Whose colours a unit wears
  readonly faction?: string;
  readonly thing?: string | ThingDef;
  readonly at: number;
  // Towards whoever watches, missing = 0
  readonly near?: number;
  // The same from wherever somebody watches, for what a figure holds up: it always shows its front
  readonly before?: number;
  readonly high?: number;
  readonly face?: Side;
  readonly size?: number;
  // Comes only with its cue `enters`
  readonly later?: true;
  // A thing that looks where it goes, such as an animal. Units always do
  readonly turns?: true;
};

// Whatever a cue does not mention goes on as it was
export type SkitCue = {
  // Milliseconds since the scene began
  readonly at: number;
  readonly who: string;
  // For ways, jumps, turns and changes of size, and one round of a clip. Missing: at once, or as long as the clip
  readonly lasts?: number;
  readonly to?: number;
  readonly near?: number;
  readonly high?: number;
  readonly face?: Side;
  readonly size?: number;
  // Name of a movement in the kit. With `to` and without a clip it walks
  readonly clip?: string;
  // From where to where in the clip, 0 to 1. Backwards works as well. Missing = all of it
  readonly part?: readonly [number, number];
  readonly rounds?: number;
  // Stays as it is at the end of the clip instead of standing about
  readonly stays?: true;
  // Jumps so high
  readonly hop?: number;
  // Full turns: like a top, or over its head or along the ground
  readonly spins?: number;
  readonly rolls?: number;
  // A sign over the head, no word: it has to work in every language. "" takes it away
  readonly says?: string;
  readonly puff?: EffectCue | readonly PuffDef[];
  // The ground trembles, 1 = as much as it can
  readonly shakes?: number;
  readonly enters?: true;
  readonly leaves?: true;
};

export type SkitDef = {
  readonly id: string;
  readonly lasts: number;
  readonly cast: Readonly<Record<string, ActorDef>>;
  readonly cues: readonly SkitCue[];
  // A moment that is a good picture, for whoever wants nothing to move
  readonly still: number;
};

// The same on the battlefield before a battle, among those who have nothing to do with it. They may be there from the
// beginning. `arrives`: when the armies come, in milliseconds. It is played only if none of its factions fights
export type PreludeDef = SkitDef & { readonly arrives: number };

export type SkitsLook = {
  // Id of the terrain they walk on, and of the map whose light it has
  readonly ground: string;
  readonly mood?: string;
  readonly skits: readonly SkitDef[];
};
