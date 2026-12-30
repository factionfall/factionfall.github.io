// Everything to look up: the rules in short, every kind of ground, what stands on the boards, and what fighters can do. Made from the
// data of the story, so that it never says anything else than the game does.
import { DEFENDING, FLANKING, HIGH_GROUND, HIGH_RANGE } from "../core/battle/attack.ts";
import { LUCK } from "../core/battle/luck.ts";
import { WOUNDED } from "../core/battle/might.ts";
import { storyText, t } from "../i18n/i18n.ts";
import type { AbilityDef, StoryPack } from "../story/types.ts";
import { terrainFacts } from "./battle/groundText.ts";
import { obstacleFacts } from "./battle/obstacleText.ts";
import { el } from "./el.ts";
import { bookHash, storyHash } from "./route.ts";

export type Entry = { readonly name: string; readonly facts: readonly string[]; readonly fill?: string };

/** The same rule under the same name is one entry: a river that flows four ways, or several plain kinds. */
function together(entries: readonly Entry[]): Entry[] {
  const known = new Map<string, Entry>();
  for (const entry of entries) {
    const key = `${entry.name}\n${entry.facts.join("\n")}`;
    if (!known.has(key)) known.set(key, entry);
  }
  return [...known.values()];
}

/** Ground on which nothing happens and nobody is slower has nothing to say. */
export function groundEntries(story: StoryPack): Entry[] {
  const plain = t("field.moveCost", { cost: 1 });
  const entries = story.terrain.map((def): Entry => {
    const fill = story.look.theme.terrain[def.id]?.fill;
    const facts = terrainFacts(story, def).filter((fact) => fact !== plain);
    return { name: storyText(story.texts, `terrain.${def.id}`), facts, ...(fill && { fill }) };
  });
  return together(entries.filter(({ facts }) => facts.length > 0));
}

/** Not what only becomes of another one: an empty ballista has no use of its own. */
export function obstacleEntries(story: StoryPack): Entry[] {
  const obstacles = story.obstacles ?? [];
  const later = new Set(
    obstacles.flatMap(({ fires, booms, spins }) => [fires?.leaves, booms?.leaves, spins?.leaves]),
  );
  return together(
    obstacles
      .filter(({ id }) => !later.has(id))
      .map(({ id }) => ({
        name: storyText(story.texts, `obstacle.${id}`),
        facts: obstacleFacts(story, id, null),
      })),
  );
}

/** Only those that somebody in this story has. How strong they are differs from fighter to fighter. */
export function abilityEntries(story: StoryPack): Entry[] {
  const used = new Set<AbilityDef["use"]>(
    story.units.flatMap(({ abilities = [] }) => abilities.map(({ use }) => use)),
  );
  return [...used].map((use) => ({ name: t(`ability.${use}`), facts: [t(`book.ability.${use}`)] }));
}

const ruleEntries = (story: StoryPack): Entry[] => [
  { name: t("book.turn"), facts: [t("book.turnInfo")] },
  { name: t("book.attack"), facts: [t("book.attackInfo", { luck: LUCK, wounded: -WOUNDED })] },
  { name: t("book.flank"), facts: [t("book.flankInfo", { percent: FLANKING })] },
  { name: t("book.height"), facts: [t("book.heightInfo", { percent: HIGH_GROUND, hexes: HIGH_RANGE })] },
  { name: t("book.zone"), facts: [t("book.zoneInfo")] },
  { name: t("book.defend"), facts: [t("book.defendInfo", { percent: -DEFENDING })] },
  { name: t("book.wait"), facts: [t("book.waitInfo")] },
  { name: t("book.shove"), facts: [t("book.shoveInfo")] },
  ...story.factions.flatMap(({ id, morale }) => {
    const sides = storyText(story.texts, `faction.${id}`);
    return morale ? [{ name: t("book.morale"), facts: [t("book.moraleInfo", { sides, ...morale })] }] : [];
  }),
];

export const bookLink = (story: StoryPack): HTMLElement =>
  el("a", { class: "button", attrs: { href: bookHash(story.id) } }, t("book.title"));

export function bookScreen(story: StoryPack): HTMLElement {
  const sections = [
    { id: "rules", title: t("book.rules"), entries: ruleEntries(story) },
    { id: "ground", title: t("book.ground"), entries: groundEntries(story) },
    { id: "things", title: t("book.things"), entries: obstacleEntries(story) },
    { id: "abilities", title: t("book.abilities"), entries: abilityEntries(story) },
  ].filter(({ entries }) => entries.length > 0);
  const cards = sections.map(({ title, entries }) => {
    const list = entries.map((entry) => ({ entry, element: card(entry) }));
    const element = el(
      "section",
      {},
      el("h2", {}, title),
      el("div", { class: "city-cards" }, ...list.map((one) => one.element)),
    );
    return { element, list };
  });
  const nothing = el("p", { class: "muted" }, t("book.nothing"));
  nothing.hidden = true;
  const search = (wanted: string) => {
    const words = wanted.trim().toLocaleLowerCase();
    let found = false;
    for (const { element, list } of cards) {
      for (const one of list) one.element.hidden = !textOf(one.entry).includes(words);
      element.hidden = list.every((one) => one.element.hidden);
      found ||= !element.hidden;
    }
    nothing.hidden = found;
  };
  const field: HTMLInputElement = el("input", {
    class: "book-search",
    attrs: { type: "search", placeholder: t("book.search"), "aria-label": t("book.search") },
    on: { input: () => search(field.value) },
  });
  return el(
    "div",
    { class: "setup-screen" },
    el(
      "header",
      { class: "setup-header" },
      el("a", { class: "button", attrs: { href: storyHash(story.id) } }, t("practice.leave")),
      el("h1", {}, t("book.title")),
      field,
    ),
    el("p", {}, t("book.intro")),
    ...cards.map(({ element }) => element),
    nothing,
  );
}

const textOf = ({ name, facts }: Entry): string => [name, ...facts].join(" ").toLocaleLowerCase();

const card = ({ name, facts, fill }: Entry): HTMLElement =>
  el(
    "article",
    { class: "book-card" },
    el(
      "h3",
      {},
      ...(fill
        ? [el("span", { class: "swatch", vars: { "--fill": fill }, attrs: { "aria-hidden": "true" } })]
        : []),
      name,
    ),
    ...facts.map((fact) => el("p", {}, fact)),
  );
