// What comes out of obstacles when somebody uses them: see FlyingDef in src/story/model.ts.
import type { FlyingDef, ThingDef } from "../../../src/story/model.ts";
import { emptyRack, flyingBoomerang } from "./drowsy.ts";
import { limb, tube } from "./forms.ts";
import { hook, rod } from "./outing.ts";
import { flyingCake } from "./slapstick.ts";
import { glove } from "./toys.ts";

/** As long as a figure is high: it goes through a whole row. */
const bolt: ThingDef = {
  extra: [
    tube("", "#8a5a38", [0, 0, -0.9], [0, 0, 0.8], [0.09, 0.09]),
    limb("", "#c4ccd8", [0, 0, 0.7], [0, 0, 1.15], [0.2, 0.03]),
    ...([0, 1, 2] as const).map((at) => {
      const [x, y] = [Math.sin(at * 2.1) * 0.2, Math.cos(at * 2.1) * 0.2];
      return limb("", "#d8482c", [x, y, -0.95], [0, 0, -0.5], [0.12, 0.05]);
    }),
  ],
};
const cake: FlyingDef = { thing: flyingCake, spins: 1 };
const fist: FlyingDef = {
  thing: {
    extra: [
      ...glove([0, 0, 0], 0.42),
      // A piece of the spring
      ...[1, 2, 3, 4].map((at) =>
        tube("", "#c4ccd8", [0, 0, -0.3 - at * 0.16], [0, 0, -0.36 - at * 0.16], [0.24, 0.24]),
      ),
    ],
  },
};

export const flying: Readonly<Record<string, FlyingDef>> = {
  "boomerang-rack": { thing: flyingBoomerang, spins: 7, bare: emptyRack },
  ...{ "cake-stand": cake, "cake-stand-two": cake, "cake-stand-one": cake },
  ...{ "jack-box": fist, "jack-box-last": fist },
  ...{
    "fishing-rod": { thing: hook, bare: rod(0, false) },
    "fishing-rod-worn": { thing: hook, bare: rod(1, false) },
  },
  ...{ ballista: { thing: bolt }, "ballista-last": { thing: bolt } },
};
