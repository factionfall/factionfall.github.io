// Beside a settlement: what the chosen structure is good for. Who can be hired there, or what it costs to build it.
import { buildRefusal, freeSlots, hireRefusal, hiresOf } from "../../../../core/realm/settle.ts";
import type { Settlement } from "../../../../core/realm/state.ts";
import { storyText, t } from "../../../../i18n/i18n.ts";
import type { Amounts } from "../../../../story/types.ts";
import { unitName } from "../../../battle/names.ts";
import { el } from "../../../el.ts";
import { priceButton, priceSigns } from "../price.ts";
import { faceOf, factsOf, type Told } from "../realmCards.ts";
import { refusalText } from "../realmText.ts";

/** For how many of them the purse would do. */
const affordable = (purse: Amounts, price: Amounts): number =>
  Math.min(...Object.entries(price).map(([id, each]) => Math.floor((purse[id] ?? 0) / Math.max(1, each))));

/** Before anything is chosen. Its name stands over the picture. */
export function townCard({ story }: Told, home: Settlement, guarded: boolean): HTMLElement {
  const hint = freeSlots(home) === 0 ? "realm.townFull" : guarded ? "realm.townHint" : "realm.townEmpty";
  return el(
    "section",
    { class: "realm-card" },
    el(
      "p",
      { class: "muted" },
      t(home.slots > 3 ? "realm.town" : "realm.village", {
        people: storyText(story.texts, `faction.${home.faction}`),
        free: freeSlots(home),
        slots: home.slots,
      }),
    ),
    el("p", {}, t(hint)),
  );
}

export function structureCard(
  told: Told,
  home: Settlement,
  id: string,
  on: { readonly onBuild: () => void; readonly onHire: (unit: string) => void },
): HTMLElement {
  const { story, def, realm } = told;
  const text = (key: string) => storyText(story.texts, key);
  const name = text(`structure.${id}`);
  const structure = def.structures.find((one) => one.id === id);
  const head = [el("h2", {}, name), el("p", {}, text(`structure.${id}.about`))];
  if (!structure) return el("section", { class: "realm-card" }, ...head);
  const units = structure.hires?.[home.faction] ?? [];

  if (home.built.includes(id)) {
    const offers = hiresOf(def, home).filter(({ unit }) => units.includes(unit));
    const refusals = offers.map(({ price }) => hireRefusal(def, realm, home, price));
    // The same for all of them: once is enough
    const why = refusals.find((one) => one !== null);
    return el(
      "section",
      { class: "realm-card" },
      ...head,
      ...(why ? [el("p", { class: "refusal" }, refusalText(why))] : []),
      el(
        "div",
        { class: "hires" },
        ...offers.map(({ unit, price }, index) =>
          el(
            "div",
            { class: "city-card unit-card hire" },
            ...faceOf(told, unit, home.faction),
            el(
              "div",
              { class: "city-text" },
              el("strong", {}, unitName(story, unit)),
              ...(refusals[index] === null
                ? [
                    el(
                      "span",
                      { class: "muted" },
                      t("realm.enoughFor", { count: affordable(realm.purse, price) }),
                    ),
                  ]
                : []),
              factsOf(told, unit),
            ),
            priceButton(
              story,
              price,
              t("realm.call"),
              t("realm.hire", { unit: unitName(story, unit) }),
              refusals[index] === null,
              () => on.onHire(unit),
            ),
          ),
        ),
      ),
    );
  }
  const roundsText = (count: number) => t(count === 1 ? "realm.oneRound" : "realm.rounds", { count });
  if (home.site?.structure === id)
    return el(
      "section",
      { class: "realm-card" },
      ...head,
      el("p", {}, t("realm.site", { structure: name, count: roundsText(home.site.rounds) })),
    );
  const refusal = buildRefusal(def, realm, home, id);
  return el(
    "section",
    { class: "realm-card" },
    ...head,
    ...(units.length > 0
      ? [
          el(
            "div",
            { class: "fighters" },
            ...units.map((unit) =>
              el("span", { class: "fighter" }, ...faceOf(told, unit, home.faction), unitName(story, unit)),
            ),
          ),
        ]
      : []),
    ...(structure.income ? [el("p", {}, `${t("realm.each")} `, priceSigns(story, structure.income))] : []),
    el("p", { class: "muted" }, `⌛ ${roundsText(structure.rounds)}`),
    ...(refusal ? [el("p", { class: "refusal" }, refusalText(refusal))] : []),
    priceButton(
      story,
      structure.cost,
      t("realm.build"),
      t("realm.buildThis", { structure: name }),
      refusal === null,
      on.onBuild,
    ),
  );
}
