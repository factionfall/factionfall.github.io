// What is told about whatever was chosen on the map, and what can be done with it: an army, a settlement, or somebody in the way.
import type { Training } from "../../../core/realm/settle.ts";
import {
  buildRefusal,
  foundRefusal,
  freeSlots,
  hireRefusal,
  hiresOf,
  isProven,
  trainingFor,
} from "../../../core/realm/settle.ts";
import {
  type Band,
  type BandSquad,
  canPay,
  halvesOf,
  type RealmState,
  type Settlement,
} from "../../../core/realm/state.ts";
import { unitDef } from "../../../core/rules.ts";
import { storyText, t } from "../../../i18n/i18n.ts";
import type { RealmDef } from "../../../story/realm.ts";
import type { Amounts, StoryPack } from "../../../story/types.ts";
import { unitName } from "../../battle/names.ts";
import { skillTexts, unitFacts } from "../../battle/squadText.ts";
import { button, sureButton } from "../../button.ts";
import { el } from "../../el.ts";
import { fold } from "../../fold.ts";
import { gains, talentsOf, talentText } from "../../ladder/unitCards.ts";
import type { UnitPicture } from "../../world/worldInfo.ts";
import { pips } from "./realmSigns.ts";
import { priceText, refusalText, settlementName, stepsText } from "./realmText.ts";

export type Told = {
  readonly story: StoryPack;
  readonly def: RealmDef;
  readonly realm: RealmState;
  readonly picture: UnitPicture;
};

const faceOf = ({ picture }: Told, unit: string, faction: string): Node[] => {
  const face = picture(unit, faction);
  return face ? [face] : [];
};

const factsOf = ({ story }: Told, unit: string) =>
  fold(
    "facts",
    el("summary", {}, t("campaign.skills")),
    el("span", { class: "muted" }, unitFacts(story, unit).join(" · ")),
    ...skillTexts(story, unit).map((skill) => el("span", {}, skill)),
  );

/** A bar and the numbers, so that nothing depends on colour or length alone. */
const healthBar = (health: number, full: number): HTMLElement => {
  const bar = el("span", { class: "realm-health", attrs: { "aria-hidden": true } }, el("i"));
  bar.style.setProperty("--share", `${Math.round((100 * health) / full)}%`);
  return el("span", { class: "realm-life" }, bar, t("realm.health", { health, full }));
};

/** For how many rounds a map explains how armies march. After that it stands in the help. */
const NEW = 3;

/** Who marches, how far they still get, and what to do about it. */
export function marchCard({ story, def, realm }: Told, band: Band, name: string): HTMLElement {
  const left = halvesOf(band);
  const hint = left === 0 ? "realm.noSteps" : realm.round <= NEW ? "realm.hint" : null;
  return el(
    "section",
    { class: "realm-card realm-steps" },
    el("h2", {}, t("realm.army", { name })),
    el(
      "p",
      {},
      pips(band, def.march),
      el("strong", {}, t("realm.steps", { steps: stepsText(left), march: def.march })),
    ),
    ...(hint ? [el("p", { class: "muted" }, t(hint, { name }))] : []),
    el(
      "p",
      { class: "muted" },
      t("realm.armyFacts", {
        people: storyText(story.texts, `faction.${band.faction}`),
        count: band.squads.length + 1,
        most: def.most,
      }),
    ),
  );
}

export function armyCard(
  told: Told,
  band: Band,
  leader: { readonly name: string; readonly unit: string },
  on: {
    readonly onTrain: (index: number, to: string) => void;
    readonly onDismiss: (index: number) => void;
    readonly onFound: () => void;
  },
): HTMLElement {
  const { story, def, realm } = told;
  const full = unitDef(story, leader.unit).health;
  const refusal = foundRefusal(def, realm, band);
  const start = button(
    t("realm.found", { price: priceText(story, def.founding.cost) }),
    () => refusal === null && on.onFound(),
  );
  start.disabled = refusal !== null;
  return el(
    "section",
    { class: "realm-card" },
    el(
      "div",
      { class: "city-cards" },
      el(
        "div",
        { class: "city-card unit-card" },
        ...faceOf(told, leader.unit, band.faction),
        el(
          "div",
          { class: "city-text" },
          el("strong", {}, t("ladder.called", { name: leader.name, unit: unitName(story, leader.unit) })),
          healthBar(Math.max(1, Math.round((full * band.health) / 100)), full),
          factsOf(told, leader.unit),
        ),
      ),
      ...band.squads.map((squad, index) =>
        squadCard(told, band, squad, trainingFor(story, def, realm, band, squad), {
          onTrain: (to) => on.onTrain(index, to),
          onDismiss: () => on.onDismiss(index),
        }),
      ),
    ),
    el(
      "div",
      { class: "realm-row" },
      start,
      ...(refusal ? [el("span", { class: "muted" }, refusalText(refusal))] : []),
    ),
  );
}

function squadCard(
  told: Told,
  { faction }: Band,
  squad: BandSquad,
  training: Training | null,
  on: { readonly onTrain: (to: string) => void; readonly onDismiss: () => void },
): HTMLElement {
  const { story, def, realm } = told;
  const { unit, health, wins = 0 } = squad;
  const talents = talentsOf(story, unit);
  const proven = isProven(def, squad);
  const rises = unitDef(story, unit).evolves !== undefined;
  const ways = training?.to.map((to) => {
    const label = proven ? t("realm.rise") : priceText(story, training.price);
    const learn = button(label, () => on.onTrain(to), "primary");
    learn.disabled = !canPay(realm.purse, training.price);
    return el(
      "div",
      { class: "talent" },
      el("strong", {}, talentText(story, to)),
      ...gains(story, unit, to)
        .filter(Boolean)
        .map((gain) => el("span", {}, gain)),
      learn,
    );
  });
  return el(
    "div",
    { class: "city-card unit-card" },
    ...faceOf(told, unit, faction),
    el(
      "div",
      { class: "city-text" },
      el("strong", {}, unitName(story, unit)),
      ...(talents.length > 0 ? [el("span", { class: "muted" }, talents.join(", "))] : []),
      healthBar(health, unitDef(story, unit).health),
      ...(rises && def.proven !== undefined && !proven
        ? [el("span", { class: "muted" }, t("realm.wins", { wins, needed: def.proven }))]
        : []),
      factsOf(told, unit),
      ...(ways
        ? [
            fold(
              "teach",
              el("summary", {}, t(proven ? "realm.proven" : "realm.train")),
              el("div", { class: "talent-choice" }, ...ways),
            ),
          ]
        : []),
      sureButton(t("realm.dismiss"), t("realm.dismissSure"), on.onDismiss, { extra: "quiet" }),
    ),
  );
}

/** For how many of them the purse would do. */
const affordable = (purse: Amounts, price: Amounts): number =>
  Math.min(...Object.entries(price).map(([id, each]) => Math.floor((purse[id] ?? 0) / Math.max(1, each))));

export function settlementCard(
  told: Told,
  home: Settlement,
  on: { readonly onBuild: (structure: string) => void; readonly onHire: (unit: string) => void },
): HTMLElement {
  const { story, def, realm } = told;
  const text = (key: string) => storyText(story.texts, key);
  const offers = hiresOf(def, home).map(({ unit, price }) => {
    const refusal = hireRefusal(def, realm, home, price);
    const call = button(priceText(story, price), () => on.onHire(unit), "primary");
    call.disabled = refusal !== null;
    const count = affordable(realm.purse, price);
    call.setAttribute(
      "aria-label",
      t("realm.hire", { unit: unitName(story, unit), price: priceText(story, price) }),
    );
    return {
      refusal,
      card: el(
        "div",
        { class: "city-card unit-card" },
        ...faceOf(told, unit, home.faction),
        el(
          "div",
          { class: "city-text" },
          el("strong", {}, unitName(story, unit)),
          ...(refusal ? [] : [el("span", { class: "muted" }, t("realm.enoughFor", { count }))]),
          factsOf(told, unit),
        ),
        call,
      ),
    };
  });
  const plans = def.structures
    .filter(({ id }) => !home.built.includes(id) && home.site?.structure !== id)
    .map(({ id, cost, rounds }) => {
      const refusal = buildRefusal(def, realm, home, id);
      const begin = button(t("realm.build"), () => on.onBuild(id), "primary");
      begin.disabled = refusal !== null;
      begin.setAttribute("aria-label", t("realm.buildThis", { structure: text(`structure.${id}`) }));
      return el(
        "div",
        { class: "city-card" },
        el(
          "div",
          { class: "city-text" },
          el("strong", {}, text(`structure.${id}`)),
          el("span", {}, text(`structure.${id}.about`)),
          el(
            "span",
            { class: "muted" },
            `${priceText(story, cost)} · ${t(rounds === 1 ? "realm.oneRound" : "realm.rounds", { count: rounds })}`,
          ),
        ),
        el(
          "div",
          { class: "city-actions" },
          begin,
          ...(refusal ? [el("span", { class: "city-refusal" }, refusalText(refusal))] : []),
        ),
      );
    });
  // The same for all of them, unless one is only too expensive
  const why = offers.every(({ refusal }) => refusal !== null) ? offers[0]?.refusal : null;
  const built = home.built.map((id) => el("li", {}, text(`structure.${id}`)));
  if (home.site)
    built.push(
      el(
        "li",
        { class: "muted" },
        t("realm.site", { structure: text(`structure.${home.site.structure}`), count: home.site.rounds }),
      ),
    );
  return el(
    "section",
    { class: "realm-card" },
    el("h2", {}, settlementName(story, home)),
    el(
      "p",
      { class: "muted" },
      t(home.slots > 3 ? "realm.town" : "realm.village", {
        people: text(`faction.${home.faction}`),
        free: freeSlots(home),
        slots: home.slots,
      }),
    ),
    ...(built.length > 0 ? [el("ul", { class: "realm-built" }, ...built)] : []),
    ...(offers.length > 0
      ? [
          el("h3", {}, t("realm.hires")),
          ...(why ? [el("p", { class: "muted" }, refusalText(why))] : []),
          el("div", { class: "city-cards" }, ...offers.map(({ card }) => card)),
        ]
      : []),
    ...(freeSlots(home) > 0 && plans.length > 0
      ? [el("h3", {}, t("realm.plans")), el("div", { class: "city-cards" }, ...plans)]
      : []),
  );
}
