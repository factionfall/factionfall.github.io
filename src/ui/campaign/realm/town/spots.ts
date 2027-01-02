// Places on the ground of a settlement or a camp, for everything that stands there.
import type { Spot } from "../../../../story/town.ts";

/** Where the foot of a thing is in its picture, in percent from the top: view3d/town.ts. */
export const FOOT = 76;

/** `on`: a place on the picture of a house instead of its foot. */
export const placed = <E extends HTMLElement>(element: E, [x, y]: Spot, [dx, dy]: Spot = [50, FOOT]): E => {
  const vars = { "--x": x, "--y": y, "--dx": (dx - 50) / 100, "--dy": (dy - FOOT) / 100 };
  for (const [name, value] of Object.entries(vars)) element.style.setProperty(name, `${value}`);
  return element;
};
