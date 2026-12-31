// The map on which armies are raised: the ground as a drawing, and everything that stands on it as buttons.
import { type Hex, type HexKey, hexFrom, hexKey, toOffset } from "../../../core/hex.ts";
import { reachOf } from "../../../core/realm/march.ts";
import {
  type Band,
  guardsOf,
  hostOn,
  isExplored,
  landOf,
  placeOn,
  type RealmState,
  spotOf,
} from "../../../core/realm/state.ts";
import { storyText, t } from "../../../i18n/i18n.ts";
import type { RealmDef } from "../../../story/realm.ts";
import type { StoryPack } from "../../../story/types.ts";
import { el } from "../../el.ts";
import type { UnitPicture } from "../../world/worldInfo.ts";
import { settlementName } from "./realmText.ts";

/** Of one hex, in units of the drawing. */
const WIDE = 60;
const HIGH = Math.round((WIDE * 2) / Math.sqrt(3));

/** By the texture of the ground: trees, hills, waves. */
const GROWTH: Readonly<Record<string, string>> = {
  branches: "M-14 12l7-18 7 18zM2 14l7-20 7 20zM-6-2l6-16 6 16z",
  stones: "M-20 12l12-20 8 12 6-8 14 16z",
  ripples: "M-18-4q6-6 12 0t12 0 12 0M-18 8q6-6 12 0t12 0 12 0",
};
/** What stands somewhere, around the middle of 48 × 48. */
const SIGNS = {
  town: "M-18 16V-6l6-6 6 6v-10l6-7 6 7v10l6-6 6 6v22H4V6h-8v10z",
  village: "M-16 16V0L-6-10 4 0v16zM6 16V4h-1l6-7 7 7v12z",
  mine: "M-18 16L-4-10 0-4l5-9 13 29H7V8a7 7 0 0 0-14 0v8z",
  sawmill:
    "M0-14l3 5 6-2 1 6 6 2-3 5 5 4-5 4 3 5H-16l3-5-5-4 5-4-3-5 6-2 1-6 6 2zM0-2a6 6 0 1 0 0 12A6 6 0 0 0 0-2z",
  store: "M-15-8h30v7h-12v5h-6v-5h-12zM-15 2h9v5H6V2h9v13h-30z",
} as const;

export type Shown = {
  readonly realm: RealmState;
  readonly band: Band | null;
  /** What the card below is about. */
  readonly chosen: Hex | null;
};

const svg = (name: string, attrs: Readonly<Record<string, string | number>>): SVGElement => {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, `${value}`);
  return element;
};

export function sign(kind: keyof typeof SIGNS): SVGElement {
  const element = svg("svg", { viewBox: "-24 -24 48 48", "aria-hidden": "true" });
  element.append(svg("path", { d: SIGNS[kind], "fill-rule": "evenodd" }));
  return element;
}

const middleOf = (hex: Hex) => {
  const { column, row } = toOffset(hex);
  return { x: (column + (row % 2) / 2 + 0.5) * WIDE, y: (row * 0.75 + 0.5) * HIGH };
};

/** `onGo`: a hex that the chosen army can reach. `onChoose`: something that stands there. */
export function realmMap(
  story: StoryPack,
  def: RealmDef,
  { realm, band, chosen }: Shown,
  picture: UnitPicture,
  leaderOf: (band: Band) => { readonly name: string; readonly unit: string },
  on: {
    readonly onGo: (hex: Hex) => void;
    readonly onChoose: (hex: Hex) => void;
    readonly onBand: (person: string) => void;
  },
): HTMLElement {
  const columns = def.map.rows[0]?.split(" ").length ?? 0;
  const [width, height] = [(columns + 0.5) * WIDE, (def.map.rows.length * 0.75 + 0.25) * HIGH];
  const reach: ReadonlySet<HexKey> = band ? reachOf(story, def, realm, band) : new Set();
  const ground = svg("svg", { viewBox: `0 0 ${width} ${height}`, class: "realm-ground" });
  const [w, h] = [WIDE / 2 - 1, HIGH / 2 - 1];
  const outline = `M0 ${-h}L${w} ${-h / 2}V${h / 2}L0 ${h}L${-w} ${h / 2}V${-h / 2}Z`;
  const goTo = (key: HexKey) => on.onGo(hexFrom(key));
  for (const [key, { hex, terrain }] of landOf(def)) {
    const { x, y } = middleOf(hex);
    const look = story.look.theme.terrain[terrain];
    const known = isExplored(realm, hex);
    const field = svg("g", { transform: `translate(${x} ${y})`, class: known ? "" : "unknown" });
    field.append(svg("path", { d: outline, ...(known && look && { fill: look.fill }) }));
    const growth = known && look?.texture && GROWTH[look.texture];
    if (growth && look)
      field.append(
        svg("path", {
          d: growth,
          class: "growth",
          stroke: look.line,
          fill: look.texture === "ripples" ? "none" : look.line,
        }),
      );
    if (reach.has(key)) {
      field.append(svg("circle", { r: 9, class: "step" }));
      field.setAttribute("class", "near");
      const name = storyText(story.texts, `terrain.${terrain}`);
      const { column, row } = toOffset(hex);
      const label = t("realm.goTo", { place: name, column: column + 1, row: row + 1 });
      for (const [attribute, value] of [
        ["role", "button"],
        ["tabindex", "0"],
        ["aria-label", label],
      ] as const)
        field.setAttribute(attribute, value);
      field.addEventListener("click", () => goTo(key));
      field.addEventListener("keydown", (event) => {
        if (event instanceof KeyboardEvent && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          goTo(key);
        }
      });
    }
    ground.append(field);
  }

  const marker = (hex: Hex, kind: string, label: string, onPress: () => void, ...inside: readonly Node[]) => {
    const { x, y } = middleOf(hex);
    const element = el(
      "button",
      {
        class: `realm-mark ${kind}`,
        attrs: { type: "button", "aria-label": label, title: label },
        on: { click: onPress },
      },
      ...inside,
    );
    element.style.left = `${(100 * x) / width}%`;
    element.style.top = `${(100 * y) / height}%`;
    return element;
  };
  const colourOf = (faction: string) => story.look.theme.factions[faction]?.colour ?? "";
  const tinted = (element: HTMLElement, faction: string) => {
    element.style.setProperty("--faction", colourOf(faction));
    return element;
  };
  const isChosen = (hex: Hex) => (chosen && hexKey(chosen) === hexKey(hex) ? " chosen" : "");
  const threat = (count: string) => el("small", { class: "threat" }, count);
  const marks: HTMLElement[] = [];
  for (const home of realm.settlements)
    marks.push(
      tinted(
        marker(
          home.hex,
          `own${isChosen(home.hex)}`,
          settlementName(story, home),
          () => on.onChoose(home.hex),
          sign(home.slots > 3 ? "town" : "village"),
        ),
        home.faction,
      ),
    );
  for (const home of def.settlements) {
    const hex = spotOf(home);
    if (!hostOn(def, realm, hex) || !isExplored(realm, hex)) continue;
    const name = storyText(story.texts, `settlement.${home.id}`);
    const kind = sign(home.slots > 3 ? "town" : "village");
    marks.push(
      tinted(
        marker(hex, `host${isChosen(hex)}`, name, () => on.onChoose(hex), kind, threat("?")),
        home.faction,
      ),
    );
  }
  for (const place of def.places) {
    const hex = spotOf(place);
    if (!isExplored(realm, hex) || !placeOn(def, hex)) continue;
    const guards = guardsOf(def, realm, place);
    const mine = realm.held.includes(place.id) && !guards;
    if (mine && !place.income) continue;
    const mark = marker(
      hex,
      `${mine ? "own" : "free"}${isChosen(hex)}`,
      storyText(story.texts, `place.${place.id}`),
      () => on.onChoose(hex),
      sign(place.look),
      ...(guards ? [threat(`${guards.units.length}`)] : []),
    );
    marks.push(guards ? tinted(mark, guards.faction) : mark);
  }
  for (const one of realm.bands) {
    const { name, unit } = leaderOf(one);
    const face = picture(unit, one.faction);
    const chosenBand = one.person === band?.person ? " chosen" : "";
    const tired = one.moves === 0 ? " tired" : "";
    const mark = marker(
      one.hex,
      `band${chosenBand}${tired}`,
      t("realm.army", { name }),
      () => on.onBand(one.person),
      face ?? document.createTextNode(name.slice(0, 2)),
      ...[threat(`${one.squads.length + 1}`)],
    );
    marks.push(tinted(mark, one.faction));
  }
  const sheet = el("div", { class: "realm-sheet" }, ground, ...marks);
  sheet.style.setProperty("--columns", `${columns + 0.5}`);
  sheet.style.aspectRatio = `${width} / ${height}`;
  return el("div", { class: "realm-map", attrs: { role: "region", "aria-label": t("realm.map") } }, sheet);
}

/** Brings a hex into the middle, as far as the map goes. */
export function lookAt(map: HTMLElement, def: RealmDef, hex: Hex): void {
  const columns = def.map.rows[0]?.split(" ").length ?? 0;
  const { x, y } = middleOf(hex);
  const [width, height] = [(columns + 0.5) * WIDE, (def.map.rows.length * 0.75 + 0.25) * HIGH];
  map.scrollLeft = (x / width) * map.scrollWidth - map.clientWidth / 2;
  map.scrollTop = (y / height) * map.scrollHeight - map.clientHeight / 2;
}
