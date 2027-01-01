// Somebody or something in the way on the map: who they are, what there is to gain, and how it would go.
import type { Raid } from "../../../core/campaignBattle.ts";
import { distance, type Hex, hexKey, sameHex } from "../../../core/hex.ts";
import { foesOf, nearestTo, reachOf, routeTo } from "../../../core/realm/march.ts";
import {
  type Band,
  guardsOf,
  halvesOf,
  hostOn,
  isExplored,
  isGuarded,
  landOf,
  placeOn,
  spotOf,
} from "../../../core/realm/state.ts";
import { storyText, t } from "../../../i18n/i18n.ts";
import type { ChapterDef } from "../../../story/campaign.ts";
import { button } from "../../button.ts";
import { el } from "../../el.ts";
import type { Told } from "./realmCards.ts";
import { oddsText, priceText, stepsText, unitsText } from "./realmText.ts";

export type OnFoe = {
  readonly nameOf: (band: Band) => string;
  /** In percent. */
  readonly odds: (person: string, hex: Hex) => number;
  readonly onGo: (hex: Hex) => void;
  /** Another place on the map. */
  readonly onShow: (hex: Hex) => void;
  readonly onFight: (chapter: string, person: string) => void;
  readonly onRaid: (raid: Raid) => void;
};

const nearTo = ({ story, def, realm }: Told, band: Band, hex: Hex) => nearestTo(story, def, realm, band, hex);

function routeText({ story, def, realm }: Told, band: Band, to: Hex): string {
  const cost = routeTo(story, def, realm, band, to)?.cost ?? 0;
  return t("realm.route", { steps: stepsText(cost), left: stepsText(halvesOf(band) - cost) });
}

/** The way to what was chosen, or as near to it as the army gets. */
export function routeFor(told: Told, band: Band, hex: Hex): readonly Hex[] | null {
  const { story, def, realm } = told;
  const guarded = hostOn(def, realm, hex) || isGuarded(def, realm, hex);
  const to = guarded ? nearTo(told, band, hex) : hex;
  return (to && routeTo(story, def, realm, band, to)?.hexes) ?? null;
}

const cardOf = (title: string, about: readonly string[], actions: readonly Node[]) =>
  el(
    "section",
    { class: "realm-card" },
    el("h2", {}, title),
    ...about.map((line) => el("p", {}, line)),
    el("div", { class: "realm-row" }, ...actions),
  );

/** `chapters`: of the act, for what is known about those who wait for a visit. */
export function foeCard(
  told: Told,
  chapters: readonly ChapterDef[],
  hex: Hex,
  band: Band | null,
  on: OnFoe,
): HTMLElement {
  const { story, def, realm } = told;
  const { nameOf } = on;
  const text = (key: string) => storyText(story.texts, key);
  const host = hostOn(def, realm, hex);
  const place = placeOn(def, hex);
  const guards = place && guardsOf(def, realm, place);
  const about: string[] = [];
  if (host?.visit) about.push(text(`chapter.${host.visit}.aim`));
  const camp = def.places.find(({ id }) => id === host?.errand);
  if (host && camp) {
    about.push(text(`settlement.${host.id}.errand`));
    const show = t("realm.showCamp", { place: text(`place.${camp.id}`) });
    return cardOf(text(`settlement.${host.id}`), about, [
      button(show, () => on.onShow(spotOf(camp)), "primary"),
    ]);
  }
  const asked = place && def.settlements.find(({ errand }) => errand === place.id);
  if (guards && asked && hostOn(def, realm, spotOf(asked)) && isExplored(realm, spotOf(asked)))
    about.push(t("realm.asked", { settlement: text(`settlement.${asked.id}`) }));
  if (guards)
    about.push(
      t("realm.guards", {
        faction: text(`faction.${guards.faction}`),
        units: unitsText(story, guards.units),
      }),
    );
  if (guards?.boss || chapters.some(({ id, boss }) => boss && id === host?.visit))
    about.push(t("realm.boss"));
  if (guards && place?.gain) about.push(t("realm.loot", { amounts: priceText(story, place.gain) }));
  if (place?.income) about.push(t("realm.income", { amounts: priceText(story, place.income) }));
  const terrain = landOf(def).get(hexKey(hex))?.terrain;
  const title = host
    ? text(`settlement.${host.id}`)
    : text(place && (guards || place.income) ? `place.${place.id}` : `terrain.${terrain}`);
  const actions: Node[] = [];
  if (band && (host || guards)) {
    const name = nameOf(band);
    about.push(t("realm.odds", { name, odds: oddsText(on.odds(band.person, hex)) }));
    if (foesOf(def, realm, band).some((one) => sameHex(one, hex)))
      actions.push(
        button(
          t(host ? "realm.visit" : "realm.attack", { name }),
          () => (host?.visit ? on.onFight(host.visit, band.person) : on.onRaid({ person: band.person, hex })),
          "primary",
        ),
      );
    else {
      const near = nearTo(told, band, hex);
      if (near) {
        about.push(routeText(told, band, near));
        actions.push(button(t("realm.approach", { name }), () => on.onGo(near), "primary"));
      } else about.push(t(distance(band.hex, hex) === 1 ? "realm.tired" : "realm.tooFar", { name }));
    }
  } else if (band && !sameHex(band.hex, hex)) {
    if (reachOf(story, def, realm, band).has(hexKey(hex))) {
      about.push(routeText(told, band, hex));
      actions.push(button(t("realm.goHere", { name: nameOf(band) }), () => on.onGo(hex), "primary"));
    } else about.push(t("realm.tooFar", { name: nameOf(band) }));
  }
  return cardOf(title, about, actions);
}
