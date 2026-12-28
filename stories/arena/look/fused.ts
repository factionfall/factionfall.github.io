// Those who two others have become (factions/fused.ts): face and colours of one of the two at its best, and a new shape
// (forms.ts). A herald is known by what towers on its back, a bulwark by its breadth, a striker by what it rides or crawls
// on. A legend has two of these shapes and a crown, a titan all of them.
import type { ModelDef } from "../../../src/story/model.ts";
import type { Colour } from "../../../src/story/types.ts";
import { FACTIONS } from "../factions/fused.ts";
import { armies } from "../factions/units.ts";
import { FORMS, type FormName } from "./forms.ts";
import { GOLD } from "./peoples.ts";
import { crown } from "./unlocked.ts";

const [GUARD, CASTER, CHAMPION, COLOSSUS] = [2, 3, 4, 8];

/** The colour of their magic. */
const GLOW: Record<(typeof FACTIONS)[number], Colour> = {
  humans: "#ffe28a",
  orcs: "#9cf07a",
  darkelves: "#c98aff",
  demons: "#ff6a2a",
  dwarves: "#6fd6ff",
  necromancers: "#5affd6",
};

type Sign = {
  /** Hits from two hexes away with what it holds: nothing flies. */
  readonly reach?: true;
  /** Whose figure it is. */
  readonly from: number;
  /** What it has become. */
  readonly forms: readonly FormName[];
  readonly size: number;
  readonly crown?: "gold" | "glow";
};
/** In the order of factions/fused.ts. */
const SIGNS: readonly Sign[] = [
  { from: CASTER, forms: ["herald"], size: 1.12 },
  { from: GUARD, forms: ["bulwark"], size: 1.14 },
  { from: CHAMPION, forms: ["striker"], size: 1.02, reach: true },
  { from: CASTER, forms: ["herald", "bulwark"], size: 1.3, crown: "gold" },
  { from: CHAMPION, forms: ["herald", "striker"], size: 1.1, crown: "glow", reach: true },
  { from: GUARD, forms: ["bulwark", "striker"], size: 1.12, crown: "gold" },
  { from: COLOSSUS, forms: ["herald", "bulwark", "striker"], size: 0.86, crown: "glow", reach: true },
];
/** In the way of what is on the back now. */
const CLOAK = /_(Cape|Cloak)$/;
const LEG = /_Leg(Left|Right)$/;
const BASIC = 9;

/** `figures`: everybody else, by key. */
export const fusedLooks = (figures: Readonly<Record<string, ModelDef>>): Record<string, ModelDef> =>
  Object.fromEntries(
    FACTIONS.flatMap((faction) =>
      SIGNS.map(({ from, forms, size, crown: worn, reach }, index): [string, ModelDef] => {
        const army = armies[faction] ?? [];
        const parent = figures[`unit.${army[from]}.3`];
        if (!parent) throw new Error(`Nobody looks like role ${from} of ${faction}`);
        const glow = GLOW[faction];
        const grown = forms.map((form) => FORMS[faction][form](glow));
        const legless = grown.some((form) => form.legless);
        const percent = (of: "wide" | "high") =>
          grown.reduce((by, form) => (by * (form[of] ?? 100)) / 100, size);
        const [wide, high] = parent.size ?? [1, 1];
        const joints = grown.flatMap((form) => form.joints ?? []);
        return [
          `unit.${army[BASIC + index]}`,
          {
            ...{ ...parent, ...(reach && { reach }), ...(joints.length > 0 && { joints }) },
            lift: Math.max(...grown.map(({ lift = 0 }) => lift)),
            parts: parent.parts.filter((part) => !CLOAK.test(part) && !(legless && LEG.test(part))),
            size: [wide * percent("wide"), high * percent("high")],
            extra: [
              ...(parent.extra ?? []).filter(({ bone }) => !(legless && bone === "hips")),
              ...grown.flatMap((form) => form.extra ?? []),
              ...(worn ? crown(worn === "gold" ? GOLD : glow) : []),
            ],
            halos: [...(parent.halos ?? []), ...grown.flatMap((form) => form.halos ?? [])],
          },
        ];
      }),
    ),
  );

/** Sounds and effects by kind: those who have merged have what the one of the two has whom they look like. */
export const asBefore = <Def>(defs: Readonly<Record<string, Def>>): Record<string, Def> =>
  Object.fromEntries(
    FACTIONS.flatMap((faction) =>
      SIGNS.flatMap(({ from }, index): [string, Def][] => {
        const army = armies[faction] ?? [];
        const def = defs[army[from] ?? ""];
        return def ? [[army[BASIC + index] ?? "", def]] : [];
      }),
    ),
  );
