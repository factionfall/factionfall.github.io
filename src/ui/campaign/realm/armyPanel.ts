// An army as a row of its fighters. Whoever can rise carries an arrow, and rises right here, wherever the army is.
import { foundRefusal, isProven, rankOf, trainingFor } from "../../../core/realm/settle.ts";
import { type Band, type BandSquad, canPay, settlementOn } from "../../../core/realm/state.ts";
import { unitDef } from "../../../core/rules.ts";
import { storyText, t } from "../../../i18n/i18n.ts";
import { unitName } from "../../battle/names.ts";
import { button, sureButton } from "../../button.ts";
import { el } from "../../el.ts";
import { gains, talentsOf, talentText } from "../../ladder/unitCards.ts";
import { priceButton } from "./price.ts";
import { faceOf, factsOf, healthBar, type Told } from "./realmCards.ts";
import { refusalText } from "./realmText.ts";

/** Of the squads, or the leader. */
export type Picked = number | "leader" | null;

export type OnArmy = {
  readonly onPick: (who: Picked) => void;
  readonly onTrain: (index: number, to: string) => void;
  readonly onDismiss: (index: number) => void;
  readonly onFound: () => void;
  /** Where new ones come from. Null: nowhere. */
  readonly onMore: (() => void) | null;
};
export type Shown = {
  readonly picked: Picked;
  /** What the leader can become, if anything. */
  readonly rising: HTMLElement | null;
  /** Has just risen or come. */
  readonly fresh: Picked;
};
type Leader = { readonly name: string; readonly unit: string };

const risesNow = ({ story, def, realm }: Told, squad: BandSquad): boolean => {
  const training = trainingFor(story, def, realm, squad);
  return training !== null && canPay(realm.purse, training.price);
};

/** The same on the square of a settlement. */
export const risingIn = (told: Told, { squads }: Band): readonly boolean[] =>
  squads.map((squad) => risesNow(told, squad));

export function armyPanel(told: Told, band: Band, leader: Leader, shown: Shown, on: OnArmy): HTMLElement {
  const { story, def } = told;
  const { picked, rising, fresh } = shown;
  const ready = risingIn(told, band);
  const full = unitDef(story, leader.unit).health;
  const health = Math.max(1, Math.round((full * band.health) / 100));

  const tile = (who: Picked, unit: string, name: string, [left, most]: [number, number], rises: boolean) => {
    const bar = healthBar(left, most);
    const element = button("", () => on.onPick(picked === who ? null : who), "fighter");
    element.replaceChildren(
      ...faceOf(told, unit, band.faction),
      ...(bar.firstElementChild ? [bar.firstElementChild] : []),
      el("span", { class: "rank" }, "★".repeat(who === "leader" ? 0 : rankOf(story, unit) - 1)),
      ...(who === "leader" ? [el("span", { class: "leads" }, "♛")] : []),
      ...(rises ? [el("span", { class: "rises" }, "▲")] : []),
    );
    if (fresh === who) element.classList.add("fresh");
    element.setAttribute("aria-pressed", `${picked === who}`);
    const life = t("realm.health", { health: left, full: most });
    element.setAttribute("aria-label", [name, life, ...(rises ? [t("realm.proven")] : [])].join(", "));
    return element;
  };
  const tiles = band.squads.map((squad, index) =>
    tile(
      index,
      squad.unit,
      `${index + 1}: ${unitName(story, squad.unit)}`,
      [squad.health, unitDef(story, squad.unit).health],
      ready[index] ?? false,
    ),
  );
  const { onMore } = on;
  if (onMore && band.squads.length + 1 < def.most) {
    const more = button("+", onMore, "fighter more");
    more.setAttribute("aria-label", t("realm.more"));
    tiles.push(more);
  }
  const first = ready.indexOf(true);
  const count = ready.filter(Boolean).length;
  const squad = typeof picked === "number" ? band.squads[picked] : undefined;
  return el(
    "section",
    { class: "realm-card" },
    el(
      "div",
      { class: "fighters" },
      tile("leader", leader.unit, leader.name, [health, full], rising !== null),
      ...tiles,
    ),
    ...(picked === null && count > 0
      ? [button(`▲ ${t("realm.canRise", { count })}`, () => on.onPick(first), "primary")]
      : []),
    ...(picked === "leader" ? [leaderCard(told, band, leader, [health, full], rising)] : []),
    ...(squad && typeof picked === "number" ? [squadCard(told, squad, band.faction, picked, on)] : []),
    ...(picked === null ? founding(told, band, on) : []),
  );
}

function leaderCard(
  told: Told,
  { faction }: Band,
  { name, unit }: Leader,
  [health, full]: readonly [number, number],
  rising: HTMLElement | null,
): HTMLElement {
  if (rising) return rising;
  return el(
    "div",
    { class: "city-card unit-card" },
    ...faceOf(told, unit, faction),
    el(
      "div",
      { class: "city-text" },
      el("strong", {}, t("ladder.called", { name, unit: unitName(told.story, unit) })),
      healthBar(health, full),
      factsOf(told, unit),
    ),
  );
}

function squadCard(told: Told, squad: BandSquad, faction: string, index: number, on: OnArmy): HTMLElement {
  const { story, def, realm } = told;
  const { unit, health, wins = 0 } = squad;
  const talents = talentsOf(story, unit);
  const proven = isProven(def, squad);
  const training = trainingFor(story, def, realm, squad);
  const rises = unitDef(story, unit).evolves !== undefined;
  const teacher = def.structures.find(({ trains }) => trains?.[rankOf(story, unit) - 1]);
  const ways = (training?.to ?? []).map((to) => {
    const talent = talentText(story, to);
    const price = training?.price ?? {};
    return el(
      "div",
      { class: "talent rise" },
      ...faceOf(told, to, faction),
      el("strong", {}, talent),
      ...gains(story, unit, to)
        .filter(Boolean)
        .map((gain) => el("span", {}, gain)),
      priceButton(
        story,
        price,
        t(proven ? "realm.rise" : "realm.train"),
        `${t("realm.train")}, ${talent}`,
        canPay(realm.purse, price),
        () => on.onTrain(index, to),
      ),
    );
  });
  // What is still missing, and the other way to it
  const missing: string[] = [];
  if (rises && !proven && def.proven !== undefined)
    missing.push(t("realm.wins", { wins, needed: def.proven }));
  if (rises && !training && teacher)
    missing.push(t("realm.needsTeacher", { structure: storyText(story.texts, `structure.${teacher.id}`) }));
  if (training && !canPay(realm.purse, training.price)) missing.push(refusalText("poor"));
  if (!rises) missing.push(t("realm.highest"));
  return el(
    "div",
    { class: "realm-card fighter-card" },
    el(
      "div",
      { class: "city-text" },
      el("strong", {}, [unitName(story, unit), ...talents].join(" · ")),
      healthBar(health, unitDef(story, unit).health),
    ),
    ...(ways.length > 0 ? [el("div", { class: "talent-choice" }, ...ways)] : []),
    ...missing.map((line) => el("p", { class: "muted" }, line)),
    factsOf(told, unit),
    sureButton(t("realm.dismiss"), t("realm.dismissSure"), () => on.onDismiss(index), { extra: "quiet" }),
  );
}

function founding({ story, def, realm }: Told, band: Band, { onFound }: OnArmy): HTMLElement[] {
  const refusal = foundRefusal(def, realm, band);
  // Only where it could be: on a settlement nobody thinks of another one
  if (refusal === "taken" || settlementOn(realm, band.hex)) return [];
  const { cost } = def.founding;
  const text = t("realm.found");
  return [
    el(
      "div",
      { class: "realm-row" },
      priceButton(story, cost, text, text, refusal === null, onFound),
      ...(refusal ? [el("span", { class: "muted" }, refusalText(refusal))] : []),
    ),
  ];
}
