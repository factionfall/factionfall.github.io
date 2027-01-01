// What is told about an army in few words, and the small parts that other cards here are made of.
import { type Band, halvesOf, type RealmState } from "../../../core/realm/state.ts";
import { storyText, t } from "../../../i18n/i18n.ts";
import type { RealmDef } from "../../../story/realm.ts";
import type { StoryPack } from "../../../story/types.ts";
import { skillTexts, unitFacts } from "../../battle/squadText.ts";
import { el } from "../../el.ts";
import { fold } from "../../fold.ts";
import type { UnitPicture } from "../../world/worldInfo.ts";
import { pips } from "./realmSigns.ts";
import { stepsText } from "./realmText.ts";

export type Told = {
  readonly story: StoryPack;
  readonly def: RealmDef;
  readonly realm: RealmState;
  readonly picture: UnitPicture;
};

export const faceOf = ({ picture }: Told, unit: string, faction: string): Node[] => {
  const face = picture(unit, faction);
  return face ? [face] : [];
};

export const factsOf = ({ story }: Told, unit: string) =>
  fold(
    "facts",
    el("summary", {}, t("campaign.skills")),
    el("span", { class: "muted" }, unitFacts(story, unit).join(" · ")),
    ...skillTexts(story, unit).map((skill) => el("span", {}, skill)),
  );

/** A bar and the numbers, so that nothing depends on colour or length alone. */
export const healthBar = (health: number, full: number): HTMLElement => {
  const bar = el("span", { class: "realm-health", attrs: { "aria-hidden": true } }, el("i"));
  bar.style.setProperty("--share", `${Math.round((100 * health) / full)}%`);
  return el("span", { class: "realm-life" }, bar, t("realm.health", { health, full }));
};

/** For how many rounds a map explains how armies march. After that it stands in the help. */
const NEW = 3;

/** Who marches, and how far they still get. */
export function marchCard({ story, def }: Told, band: Band, name: string): HTMLElement {
  const left = halvesOf(band);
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

/** What to do about the steps, as long as nobody knows it. */
export function marchHint({ realm }: Told, band: Band, name: string): HTMLElement[] {
  const hint = halvesOf(band) === 0 ? "realm.noSteps" : realm.round <= NEW ? "realm.hint" : null;
  return hint ? [el("p", { class: "muted" }, t(hint, { name }))] : [];
}
