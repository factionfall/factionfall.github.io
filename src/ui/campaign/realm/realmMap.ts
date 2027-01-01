// The map on which armies are raised: the ground as a drawing, and everything that stands on it as buttons.
import { type Hex, type HexKey, hexFrom, hexKey, neighbours, toOffset } from "../../../core/hex.ts";
import { reachOf } from "../../../core/realm/march.ts";
import { chancesOf } from "../../../core/realm/settle.ts";
import {
  type Band,
  guardsOf,
  halvesOf,
  hostOn,
  isExplored,
  landOf,
  ownerOf,
  placeOn,
  type RealmState,
  spotOf,
} from "../../../core/realm/state.ts";
import { storyText, t } from "../../../i18n/i18n.ts";
import type { RealmDef } from "../../../story/realm.ts";
import type { StoryPack } from "../../../story/types.ts";
import { el } from "../../el.ts";
import type { UnitPicture } from "../../world/worldInfo.ts";
import { type Named, namesOn } from "./realmNames.ts";
import { pips, sign, svg } from "./realmSigns.ts";
import { chancesText, settlementName, stepsText } from "./realmText.ts";

/** Of one hex, in units of the drawing. */
const WIDE = 60;
const HIGH = Math.round((WIDE * 2) / Math.sqrt(3));

/** By the texture of the ground: trees, hills, waves. */
const GROWTH: Readonly<Record<string, string>> = {
  branches: "M-14 12l7-18 7 18zM2 14l7-20 7 20zM-6-2l6-16 6 16z",
  stones: "M-20 12l12-20 8 12 6-8 14 16z",
  ripples: "M-18-4q6-6 12 0t12 0 12 0M-18 8q6-6 12 0t12 0 12 0",
};
export type Shown = {
  readonly realm: RealmState;
  readonly band: Band | null;
  /** What the card below is about. */
  readonly chosen: Hex | null;
  /** Where the army would go now, from where it stands. */
  readonly route: readonly Hex[] | null;
  /** The way it has just come. */
  readonly walked: readonly Hex[] | null;
};
export type Faces = {
  readonly picture: UnitPicture;
  /** Of the whole land from above, as large as the map. Null: it is drawn here, plainly. */
  readonly painting: HTMLElement | null;
  readonly leaderOf: (band: Band) => { readonly name: string; readonly unit: string };
};

/** Milliseconds from one hex to the next. */
const PACE = 170;

const middleOf = (hex: Hex) => {
  const { column, row } = toOffset(hex);
  return { x: (column + (row % 2) / 2 + 0.5) * WIDE, y: (row * 0.75 + 0.5) * HIGH };
};

/** Darkness over everything but these hexes, with a soft edge. */
function darkOver(seen: readonly Hex[], outline: string): SVGElement[] {
  const all = { x: "-10%", y: "-10%", width: "120%", height: "120%" };
  const blur = svg("filter", { id: "realm-blur", filterUnits: "userSpaceOnUse", ...all });
  blur.append(svg("feGaussianBlur", { stdDeviation: 5 }));
  const mask = svg("mask", { id: "realm-seen", maskUnits: "userSpaceOnUse", ...all });
  const holes = svg("g", { filter: "url(#realm-blur)" });
  holes.append(svg("rect", { ...all, fill: "#fff" }));
  for (const hex of seen) {
    const { x, y } = middleOf(hex);
    holes.append(svg("path", { d: outline, transform: `translate(${x} ${y})`, class: "hole" }));
  }
  mask.append(holes);
  return [blur, mask, svg("rect", { ...all, class: "dark", mask: "url(#realm-seen)" })];
}

/** `onGo`: a hex that the chosen army can reach. `onChoose`: something that stands there. */
export function realmMap(
  story: StoryPack,
  def: RealmDef,
  { realm, band, chosen, route, walked }: Shown,
  { picture, painting, leaderOf }: Faces,
  on: {
    readonly onGo: (hex: Hex) => void;
    readonly onChoose: (hex: Hex) => void;
    readonly onBand: (person: string) => void;
  },
): HTMLElement {
  const columns = def.map.rows[0]?.split(" ").length ?? 0;
  const [width, height] = [(columns + 0.5) * WIDE, (def.map.rows.length * 0.75 + 0.25) * HIGH];
  const reach: ReadonlySet<HexKey> = band ? reachOf(story, def, realm, band) : new Set();
  const ground = svg("svg", {
    viewBox: `0 0 ${width} ${height}`,
    class: `realm-ground${painting ? " painted" : ""}`,
  });
  const [w, h] = [WIDE / 2 - 1, HIGH / 2 - 1];
  const outline = `M0 ${-h}L${w} ${-h / 2}V${h / 2}L0 ${h}L${-w} ${h / 2}V${-h / 2}Z`;
  const land = landOf(def);
  if (painting) {
    const seen = [...land.values()].filter(({ hex }) => isExplored(realm, hex)).map(({ hex }) => hex);
    // The painting goes on beyond the edge of the land
    const beyond = seen.flatMap(neighbours).filter((hex) => !land.has(hexKey(hex)));
    ground.append(...darkOver([...seen, ...beyond], outline));
  }
  const colourOf = (faction: string) => story.look.theme.factions[faction]?.colour ?? "";
  const owned = new Map<HexKey, string>([
    ...realm.settlements.map(({ hex, faction }) => [hexKey(hex), faction] as const),
    ...def.places
      .filter((place) => place.income && realm.held.includes(place.id) && !guardsOf(def, realm, place))
      .map((place) => [hexKey(spotOf(place)), ownerOf(realm, place.id)] as const),
  ]);
  const goTo = (key: HexKey) => on.onGo(hexFrom(key));
  for (const [key, { hex, terrain }] of land) {
    const { x, y } = middleOf(hex);
    const look = story.look.theme.terrain[terrain];
    const known = isExplored(realm, hex);
    const field = svg("g", { transform: `translate(${x} ${y})`, class: known ? "" : "unknown" });
    field.append(svg("path", { d: outline, ...(known && look && !painting && { fill: look.fill }) }));
    const growth = known && !painting && look?.texture && GROWTH[look.texture];
    if (growth && look)
      field.append(
        svg("path", {
          d: growth,
          class: "growth",
          stroke: look.line,
          fill: look.texture === "ripples" ? "none" : look.line,
        }),
      );
    const owner = owned.get(key);
    if (owner) {
      const area = svg("path", { d: outline, class: "owned", transform: "scale(0.93)" });
      area.style.setProperty("--faction", colourOf(owner));
      field.append(area);
    }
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
  const line = (ways: readonly (readonly Hex[])[], kind: string) =>
    svg("path", {
      d: ways.map((way) => `M${way.map((hex) => Object.values(middleOf(hex)).join(" ")).join("L")}`).join(""),
      class: kind,
    });
  if (!painting && def.roads) {
    const seen = def.roads.ways.map((way) =>
      way.map(([column, row]) => spotOf({ column, row })).filter((hex) => isExplored(realm, hex)),
    );
    ground.append(
      line(
        seen.filter(({ length }) => length > 1),
        "road",
      ),
    );
  }
  if (route) ground.append(line([route], "route under"), line([route], "route"));

  const at = (element: HTMLElement, hex: Hex) => {
    const { x, y } = middleOf(hex);
    element.style.left = `${(100 * x) / width}%`;
    element.style.top = `${(100 * y) / height}%`;
    return element;
  };
  const marker = (hex: Hex, kind: string, label: string, onPress: () => void, ...inside: readonly Node[]) =>
    at(
      el(
        "button",
        {
          class: `realm-mark ${kind}`,
          attrs: { type: "button", "aria-label": label, title: label },
          on: { click: onPress },
        },
        ...inside,
      ),
      hex,
    );
  const tinted = (element: HTMLElement, faction: string) => {
    element.style.setProperty("--faction", colourOf(faction));
    return element;
  };
  const isChosen = (hex: Hex) => (chosen && hexKey(chosen) === hexKey(hex) ? " chosen" : "");
  const threat = (count: string) => el("small", { class: "threat" }, count);
  const marks: HTMLElement[] = [];
  const named: Named[] = [];
  for (const home of realm.settlements) {
    const chances = chancesOf(story, def, realm, home);
    const name = settlementName(story, home);
    named.push({ hex: home.hex, name });
    marks.push(
      tinted(
        marker(
          home.hex,
          `own${isChosen(home.hex)}`,
          chances.length > 0 ? `${name}: ${chancesText(chances)}` : name,
          () => on.onChoose(home.hex),
          sign(home.slots > 3 ? "town" : "village"),
          ...(chances.length > 0 ? [el("small", { class: "chances" }, ...chances.map(sign))] : []),
        ),
        home.faction,
      ),
    );
  }
  for (const home of def.settlements) {
    const hex = spotOf(home);
    if (!hostOn(def, realm, hex) || !isExplored(realm, hex)) continue;
    const name = storyText(story.texts, `settlement.${home.id}`);
    named.push({ hex, name });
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
    const name = storyText(story.texts, `place.${place.id}`);
    named.push({ hex, name });
    const mark = marker(
      hex,
      `${mine ? "own" : "free"}${isChosen(hex)}`,
      name,
      () => on.onChoose(hex),
      sign(place.look),
      ...(guards ? [threat(`${guards.boss ? "★" : ""}${guards.units.length}`)] : []),
    );
    const whose = guards?.faction ?? (mine ? ownerOf(realm, place.id) : null);
    marks.push(whose ? tinted(mark, whose) : mark);
  }
  const armies = realm.bands.map(({ hex }) => hex);
  marks.push(...namesOn(named, armies, columns, chosen, at));
  for (const one of realm.bands) {
    const { name, unit } = leaderOf(one);
    const face = picture(unit, one.faction);
    const chosenBand = one.person === band?.person ? " chosen" : "";
    const tired = halvesOf(one) === 0 ? " tired" : "";
    const mark = marker(
      one.hex,
      `band${chosenBand}${tired}`,
      `${t("realm.army", { name })}: ${t("realm.steps", { steps: stepsText(halvesOf(one)), march: def.march })}`,
      () => on.onBand(one.person),
      face ?? document.createTextNode(name.slice(0, 2)),
      threat(`${one.squads.length + 1}`),
      pips(one, def.march),
    );
    if (walked && one.person === band?.person && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const places = walked.map(middleOf).map(({ x, y }) => ({
        left: `${(100 * x) / width}%`,
        top: `${(100 * y) / height}%`,
      }));
      // Only once it is on the page
      requestAnimationFrame(() => mark.animate(places, { duration: PACE * (places.length - 1) }));
    }
    marks.push(tinted(mark, one.faction));
  }
  const sheet = el("div", { class: "realm-sheet" }, ...(painting ? [painting] : []), ground, ...marks);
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
