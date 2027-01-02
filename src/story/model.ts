// Three-dimensional figures and things of a story, put together from the parts of a kit (`npm run models`, docs/ASSETS.md).
import type { EffectsLook, PuffDef } from "./effect.ts";
import type { ClipName, Paint, PartDef, Vec } from "./figure.ts";
import type { PreludeDef, SkitsLook } from "./skit.ts";
import type { TownLook } from "./town.ts";
import type { Colour } from "./types.ts";

// `hit`: from 0 to 1, when the blow lands in this clip. Missing = in the middle
export type MoveDef = { readonly clip: string; readonly hit?: number };
export type MoveDefs = Readonly<Partial<Record<ClipName, MoveDef>>>;

export type ModelDef = {
  // Names of parts in the kit. All of them share one skeleton, so they can be combined freely
  readonly parts: readonly string[];
  // Colours of the parts and what becomes of them. Lighter and darker shades of the same colour go along
  readonly paint?: readonly (readonly [Colour, Paint])[];
  // Own additions such as horns. Places in units of the kit, seen from the joint of a bone of the kit: [right, up, forward]
  readonly extra?: readonly PartDef[];
  // Joints besides those of the kit, for the legs of a beast. Each hangs on a bone of the kit, `at` as for `extra`, and turns
  // `like` another one. What `extra` puts on them is seen upright
  readonly joints?: readonly JointDef[];
  // Painted like a figure of tin: edges lighter, hollows darker
  readonly painted?: true;
  // So much higher than on its own legs, for whoever rides or stands on longer ones
  readonly lift?: number;
  // 1 = as in the kit: how wide, how high
  readonly size?: readonly [number, number];
  readonly head?: number;
  // Instead of the usual ones
  readonly moves?: MoveDefs;
  // Hits from two hexes away with what it holds, such as a spear: nothing flies
  readonly reach?: boolean;
  // Soft light around something, such as the end of a staff. Places as for `extra`
  readonly halos?: readonly HaloDef[];
};
export type JointDef = {
  readonly name: string;
  readonly parent: string;
  readonly at: Vec;
  readonly like: string;
};
export type HaloDef = {
  readonly bone: string;
  readonly at: Vec;
  readonly colour: Colour;
  readonly size: number;
};

export type ThingDef = {
  // Name in the kit. Missing = only what `extra` adds
  readonly thing?: string;
  // Own additions as for figures, but seen from the middle of the foot; `bone` does not matter. Not changed by size
  readonly extra?: readonly PartDef[];
  readonly paint?: readonly (readonly [Colour, Colour])[];
  readonly size?: number | readonly [number, number];
  // Its metals shine. Missing = all of it is stone or wood
  readonly shines?: true;
  // Degrees. Missing = differs from hex to hex
  readonly turn?: number;
  // Does not tumble when it rolls. Its right side goes ahead, and at rest it stands along the rails
  readonly wheels?: true;
};

// What comes out of an obstacle when somebody uses it, on its way
export type FlyingDef = {
  // Its front goes ahead, and its middle is at `at` [0, 0, 0]
  readonly thing: ThingDef;
  // Turns like a top, so often on the whole way. Missing = it looks ahead
  readonly spins?: number;
  // What the obstacle looks like meanwhile. Missing = as always
  readonly bare?: ThingDef;
};

// The light of a place: where the sun stands, what the sky is like and what hangs in the air
export type MoodDef = {
  readonly background: Colour;
  readonly haze: Colour;
  // Seen from the middle of the field: [right, up, forward]. strength: percent, missing = 100
  readonly sun: { readonly colour: Colour; readonly from: Vec; readonly strength?: number };
  readonly sky: Readonly<Record<"above" | "side" | "below", Colour>> & { readonly strength?: number };
  // What the island is made of below the ground. Missing = brown rock
  readonly rock?: Colour;
  // Over the whole field all the time. In `from` 1 is the edge of the field
  readonly air?: readonly PuffDef[];
};

export type ModelsLook = {
  // File in the look/ folder of the pack
  readonly kit: string;
  readonly moves: MoveDefs;
  // By look key, e.g. "unit.archer"
  readonly figures: Readonly<Record<string, ModelDef>>;
  // By id of the obstacle
  readonly obstacles: Readonly<Record<string, ThingDef>>;
  // By id of the obstacle. Missing = a streak as for whoever shoots
  readonly flying?: Readonly<Record<string, FlyingDef>>;
  // Colours of the kit that are metal, in all their shades
  readonly metals?: readonly Colour[];
  // By map id. Missing = a warm afternoon
  readonly moods?: Readonly<Record<string, MoodDef>>;
  // Fire, smoke and sparks. Without it only shots and blasts are seen
  readonly effects?: EffectsLook;
  // Settlements from the inside. Without it they are only drawn as signs
  readonly town?: TownLook;
  // What is played on the title screen
  readonly skits?: SkitsLook;
  // Now and then before a battle
  readonly preludes?: readonly PreludeDef[];
};
