// A settlement from the inside: each structure is a picture to tap, also those that could still be built. The army stands on the square.
import { buildRefusal, freeSlots, hireRefusal } from "../../../../core/realm/settle.ts";
import type { Band, Settlement } from "../../../../core/realm/state.ts";
import { storyText, t } from "../../../../i18n/i18n.ts";
import type { BuildingLook, Spot, TownLook } from "../../../../story/town.ts";
import { button } from "../../../button.ts";
import { el } from "../../../el.ts";
import { risingIn } from "../armyPanel.ts";
import { priceSigns } from "../price.ts";
import type { Told } from "../realmCards.ts";
import { sign } from "../realmSigns.ts";
import { priceText, settlementName } from "../realmText.ts";

/** Painted by whoever can (src/models.ts). */
export type TownPictures = {
  readonly look: TownLook;
  /** Where that grows. */
  readonly ground: (terrain: string) => HTMLCanvasElement;
  readonly building: (structure: string, faction: string) => HTMLCanvasElement | null;
  readonly monument: (faction: string) => HTMLCanvasElement | null;
  readonly scaffold: () => HTMLCanvasElement;
  readonly pet: () => HTMLCanvasElement;
};

/** Where the foot of a thing is in its picture, in percent from the top: view3d/town.ts. */
const FOOT = 76;
const MIDDLE: Spot = [50, 60];
/** Where they stand on the square, the leader first. */
const RANKS: readonly Spot[] = [
  [50, 88],
  [42, 82],
  [58, 82],
  [36, 75],
  [64, 75],
  [45, 73],
  [55, 73],
  [50, 79],
];
/** As long as nothing stands on which it could climb. */
const MEADOW: Spot = [31, 62];

export type InTown = {
  readonly home: Settlement;
  readonly terrain: string;
  readonly band: Band | null;
  readonly leader: { readonly name: string; readonly unit: string } | null;
  readonly chosen: string | null;
  /** What has just been begun, finished or hired: structures, or "army". */
  readonly fresh: readonly string[];
  /** Whoever calls something: a structure, or "pet". */
  readonly says: { readonly who: string; readonly text: string } | null;
};
export type OnTown = {
  readonly onChoose: (structure: string | null) => void;
  readonly onPet: () => void;
  readonly onLeave: () => void;
  /** To the next settlement. Null: there is only one. */
  readonly onNext: (() => void) | null;
};

const placed = <E extends HTMLElement>(element: E, [x, y]: Spot, [dx, dy]: Spot = [50, FOOT]): E => {
  const vars = { "--x": x, "--y": y, "--dx": (dx - 50) / 100, "--dy": (dy - FOOT) / 100 };
  for (const [name, value] of Object.entries(vars)) element.style.setProperty(name, `${value}`);
  return element;
};

export function townView(told: Told, pictures: TownPictures | null, town: InTown, on: OnTown): HTMLElement {
  const { story, def, realm } = told;
  const { home, band, leader, chosen, fresh, says } = town;
  const look = pictures?.look;
  const colour = story.look.theme.factions[home.faction]?.colour;

  // Without pictures of their own they stand in two rows
  const spotFor = (index: number): Spot => [14 + 24 * (index % 4), index < 4 ? 32 : 90];
  const buildingOf = (id: string): BuildingLook | undefined => look?.buildings[id];
  const houses = def.structures.flatMap(({ id, cost, hires, price }, index) => {
    const built = home.built.includes(id);
    const site = home.site?.structure === id ? home.site : null;
    if (!built && !site && freeSlots(home) < 1) return [];
    const name = storyText(story.texts, `structure.${id}`);
    const state = built ? "built" : site ? "site" : "plot";
    const sends = (hires?.[home.faction]?.length ?? 0) > 0;
    const calls = built && sends && hireRefusal(def, realm, home, price ?? {}) === null;
    const rounds = site
      ? t(site.rounds === 1 ? "realm.oneRound" : "realm.rounds", { count: site.rounds })
      : "";
    const label = built
      ? name
      : site
        ? t("realm.site", { structure: name, count: rounds })
        : // Only shows it: what builds is the button on its card, and both need a name of their own
          `${name}, ${priceText(story, cost)}`;
    const element = button("", () => on.onChoose(chosen === id ? null : id), `house ${state}`);
    element.classList.toggle("chosen", chosen === id);
    element.classList.toggle("fresh", fresh.includes(id));
    element.classList.toggle("dear", state === "plot" && buildRefusal(def, realm, home, id) !== null);
    element.setAttribute("aria-label", label);
    element.setAttribute("aria-pressed", `${chosen === id}`);
    element.append(
      pictures?.building(id, home.faction) ?? sign(built ? "town" : "build"),
      ...(site && pictures ? [pictures.scaffold()] : []),
    );
    const at = buildingOf(id)?.at ?? spotFor(index);
    const smoke = built ? buildingOf(id)?.smoke : undefined;
    const tag = el(
      "span",
      {
        class: `town-tag ${state}`,
        // A name that hangs over another house still means its own one
        attrs: { "aria-hidden": true, "data-of": label },
        on: { click: () => element.click() },
      },
      ...(state === "plot" ? ["＋ "] : []),
      name,
      ...(state === "plot" ? [priceSigns(story, cost)] : []),
      ...(site ? [el("small", {}, `⌛ ${rounds}`)] : []),
      ...(calls ? [el("i", { class: "calls", attrs: { "aria-hidden": true } })] : []),
    );
    return [
      placed(element, at),
      placed(tag, at),
      ...(smoke ? [placed(el("span", { class: "smoke" }, el("i"), el("i"), el("i")), at, smoke)] : []),
    ];
  });

  const scene = el("div", { class: "town-scene" });
  const ground = pictures?.ground(town.terrain);
  if (ground) scene.append(ground);
  scene.append(...houses);
  const monument = pictures?.monument(home.faction);
  if (monument) scene.append(placed(el("span", { class: "house monument" }, monument), MIDDLE));
  if (band && leader)
    scene.append(square(told, band, leader, fresh.includes("army"), () => on.onChoose(null)));

  // On another roof each round
  const roofs = home.built.flatMap((id) => buildingOf(id) ?? []);
  const roof = roofs[realm.round % Math.max(1, roofs.length)];
  const [petAt, petOn]: readonly [Spot, Spot] = roof ? [roof.at, roof.top] : [MEADOW, [50, FOOT]];
  if (pictures) {
    const pet = button("", on.onPet, "pet");
    pet.setAttribute("aria-label", storyText(story.texts, "pet"));
    pet.append(pictures.pet());
    pet.classList.toggle("fresh", says?.who === "pet");
    pet.classList.toggle("low", roof !== undefined && petAt[1] > 50);
    scene.append(placed(pet, petAt, petOn));
  }
  if (says) {
    const pets = says.who === "pet";
    const at = pets ? petAt : (buildingOf(says.who)?.at ?? MIDDLE);
    const bubble = el("p", { class: "town-says", attrs: { "aria-live": "polite" } }, says.text);
    // Under the back row: above it there is no room
    bubble.classList.toggle("under", at[1] < 50);
    bubble.classList.toggle("bleats", pets);
    scene.append(placed(bubble, at, pets ? petOn : [50, 20]));
  }

  const { onNext } = on;
  const name = settlementName(story, home);
  const next = onNext ? [button("›", onNext)] : [];
  for (const one of next) one.setAttribute("aria-label", t("realm.nextTown"));
  const element = el(
    "div",
    { class: "town", attrs: { role: "region", "aria-label": name } },
    scene,
    el(
      "div",
      { class: "town-bar" },
      button(t("realm.toMap"), on.onLeave),
      el("h2", { class: "town-name" }, name),
      ...next,
    ),
  );
  if (colour) element.style.setProperty("--faction", colour);
  return element;
}

/** All of them together are one thing to tap. */
function square(
  told: Told,
  band: Band,
  leader: { readonly name: string; readonly unit: string },
  fresh: boolean,
  onPress: () => void,
): HTMLElement {
  const ready = [false, ...risingIn(told, band)];
  const units = [leader.unit, ...band.squads.map(({ unit }) => unit)];
  const touch = button("", onPress, "square-touch");
  touch.setAttribute("aria-label", t("realm.army", { name: leader.name }));
  return el(
    "div",
    { class: "square" },
    ...units.slice(0, RANKS.length).map((unit, index) => {
      const face = told.picture(unit, band.faction);
      const one = el(
        "span",
        { class: fresh && index === units.length - 1 ? "soldier fresh" : "soldier" },
        ...(face ? [face] : []),
        ...(ready[index] ? [el("i", { class: "rises" }, "▲")] : []),
      );
      one.style.setProperty("--wait", `${-0.37 * index}s`);
      return placed(one, RANKS[index] ?? MIDDLE);
    }),
    touch,
  );
}
