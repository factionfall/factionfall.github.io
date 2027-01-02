// Who can become whom, as a page for players: ranks, talents and every way to merge, with a picture for each faction.
// GitHub draws the ```mermaid blocks. Everything comes from the pack, so a page is never out of date (test/scripts/unit-pages.test.mjs).
import { de } from "../../src/i18n/de.ts";
import { en } from "../../src/i18n/en.ts";

const WORDS = {
  en: {
    menu: en,
    title: "Who becomes whom",
    other: "auf Deutsch",
    intro:
      "All fighters of the game, how they rise and what two of them become together. This page is made from the data of the game (`npm run unit-pages`).",
    rules: "How it works",
    ranks: [
      "**Rising:** with experience and gems each recruited fighter rises twice, to ★ and to ★★. Each time you choose one talent.",
      "**Merging:** two *different* fighters become one. For the first step both need at least ★. What they have learned from talents and experience begins anew, the higher level stays.",
      "**Tiers:** ✦ master, ✦✦ legend, ✦✦✦ titan. It works the same way in every faction.",
    ],
    whole: "The whole way to a titan takes {fighters} fighters, and {gems} gems for merging alone.",
    fighters: "Fighters you can recruit",
    merged: "What two of them become",
    values: "Values with the first talent of each choice, without levels and equipment.",
    columns: ["Fighter", "Health ☆ / ★ / ★★", "Attack ☆ / ★ / ★★", "Reach", "Can"],
    ways: ["Becomes", "From", "Price", "From battle", "Health", "Attack", "Reach", "Can"],
    both: "with anybody else, both from {rank} on",
    any: "any two from {rank} on",
    two: "two of",
    wins: "{battle}, after {wins} wins",
    plus: "and",
    gather: "Gather force",
    drains: "Drains life",
    fervour: "Battle rage",
    firewalks: "Walks through fire",
    fireproof: "Fireproof",
  },
  de: {
    menu: de,
    title: "Wer wird was?",
    other: "in English",
    intro:
      "Alle Kämpfer des Spiels, wie sie aufsteigen und was aus zweien zusammen wird. Die Seite entsteht aus den Daten des Spiels (`npm run unit-pages`).",
    rules: "So geht es",
    ranks: [
      "**Aufsteigen:** Mit Erfahrung und Gems steigt jeder angeworbene Kämpfer zweimal auf, zu ★ und zu ★★. Jedes Mal wählst du ein Talent.",
      "**Verschmelzen:** Aus zwei *verschiedenen* Kämpfern wird einer. Für den ersten Schritt brauchen beide mindestens ★. Talente und Erfahrung beginnen von vorn, die höhere Stufe bleibt.",
      "**Ränge darüber:** ✦ Meister, ✦✦ Legende, ✦✦✦ Titan. Das geht in jedem Volk gleich.",
    ],
    whole:
      "Der ganze Weg bis zum Titan braucht {fighters} Kämpfer und allein für das Verschmelzen {gems} Gems.",
    fighters: "Kämpfer zum Anwerben",
    merged: "Was aus zweien wird",
    values: "Werte mit dem jeweils ersten Talent der Auswahl, ohne Stufen und Ausrüstung.",
    columns: ["Kämpfer", "Leben ☆ / ★ / ★★", "Angriff ☆ / ★ / ★★", "Reichweite", "Kann"],
    ways: ["Wird zu", "Aus", "Preis", "Ab Kampf", "Leben", "Angriff", "Reichweite", "Kann"],
    both: "mit jemand anderem, beide ab {rank}",
    any: "zwei beliebige ab {rank}",
    two: "zwei von",
    wins: "{battle}, nach {wins} Siegen",
    plus: "und",
    gather: "Kraft sammeln",
    drains: "Blutdurst",
    fervour: "Kampfrausch",
    firewalks: "Feuerläufer",
    fireproof: "Feuerfest",
  },
};

/** File of each language, beside the description of the story. */
export const pageOf = (story, language) =>
  `docs/stories/${story}-units${language === "en" ? "" : `.${language}`}.md`;

export const LANGUAGES = Object.keys(WORDS);

const table = (head, rows) =>
  [head, head.map(() => "---"), ...rows].map((cells) => `| ${cells.join(" | ")} |`).join("\n");

export function unitPage(pack, language) {
  const words = WORDS[language];
  const [ladder] = pack.ladders;
  const texts = pack.texts[language];
  const units = new Map(pack.units.map((unit) => [unit.id, unit]));
  const name = (id) => texts[`unit.${id}`];
  const merges = ladder.merges ?? [];
  const recruited = new Set([
    ...ladder.steps.flatMap(({ joins }) => joins),
    ...ladder.unlocks.map(({ role }) => role),
  ]);
  const roles = [...recruited].sort((one, other) => one - other);
  const prices = (cost) =>
    Object.entries(cost)
      .map(([id, count]) => `${count} ${texts[`resource.${id}`]}`)
      .join(", ");
  const can = ({ abilities = [], charge, drains, fervour, firewalks, fireproof }) =>
    [
      ...abilities.map(({ use }) => words.menu[`ability.${use}`]),
      ...(charge ? [words.gather] : []),
      ...(drains ? [words.drains] : []),
      ...(fervour ? [words.fervour] : []),
      ...(firewalks ? [words.firewalks] : []),
      ...(fireproof ? [words.fireproof] : []),
    ].join(", ") || "–";
  /** The unit on each rank, along the first talents. */
  const ranks = (id) => [id, ...(units.get(id).evolves?.to.slice(0, 1).flatMap(ranks) ?? [])];

  // Everything that goes into the last one. A merge that needs a rank begins with two who were recruited
  const wayTo = (role) => {
    const { of, cost } = merges.findLast((one) => one.role === role);
    const parts = of.every((one) => recruited.has(one)) ? [] : of.slice(0, 2).map(wayTo);
    return {
      fighters: parts.reduce((sum, part) => sum + part.fighters, parts.length > 0 ? 0 : 2),
      gems: parts.reduce((sum, part) => sum + part.gems, cost.gems),
    };
  };
  const { fighters, gems } = wayTo(merges.at(-1).role);

  const section = (faction) => {
    const first = (role) => ladder.armies[faction][role];
    const become = ({ role, to }) => ranks(first(role))[to - 1];
    const names = (list) => list.map((role) => name(first(role)));
    const listed = (list) => new Intl.ListFormat(language, { type: "disjunction" }).format(list);
    const starred = (text, rank) => text.replace("{rank}", "★".repeat(rank - 1));
    const from = ({ of, with: one, from: rank }) => {
      if (one) return `${listed(names(one))}, ${starred(words.both, rank)}`;
      if (of.length === 2) return names(of).join(` ${words.plus} `);
      if (of.every((role) => recruited.has(role))) return starred(words.any, rank);
      return `${words.two} ${names(of).join(", ")}`;
    };
    const since = ({ role, battle }) => {
      const unlock = ladder.unlocks.find((one) => one.role === role);
      if (battle || !unlock) return battle ?? 1;
      return words.wins.replace("{battle}", unlock.from).replace("{wins}", unlock.wins);
    };
    const arrows = merges.flatMap((merge, index) => {
      const { role, of, with: one, from: rank } = merge;
      const target = `r${role}["${name(become(merge))}"]`;
      if (one) {
        return [`  g${index}["${names(one).join("<br>")}"] -->|"${starred(words.both, rank)}"| ${target}`];
      }
      if (of.every((part) => recruited.has(part))) return [];
      return of.map((part) => `  r${part}["${name(first(part))}"] --> ${target}`);
    });
    return [
      `## ${texts[`faction.${faction}`]}`,
      ["```mermaid", "flowchart LR", ...arrows, "```"].join("\n"),
      `### ${words.merged}`,
      table(
        words.ways,
        merges.map((merge) => {
          const unit = units.get(become(merge));
          return [
            ...[`**${name(unit.id)}**`, from(merge), prices(merge.cost), since(merge)],
            ...[unit.health, unit.attack, unit.range ?? 1, can(unit)],
          ];
        }),
      ),
      `### ${words.fighters}`,
      words.values,
      table(
        words.columns,
        roles.map((role) => {
          const line = ranks(first(role)).map((id) => units.get(id));
          const values = (key) => line.map((unit) => unit[key]).join(" / ");
          return [name(first(role)), values("health"), values("attack"), line[0].range ?? 1, can(line[0])];
        }),
      ),
    ].join("\n\n");
  };

  const factions = Object.keys(ladder.armies);
  const anchor = (faction) => texts[`faction.${faction}`].toLowerCase().replaceAll(" ", "-");
  const other = LANGUAGES.find((one) => one !== language);
  return `${[
    `# ${texts["story.name"]}: ${words.title}`,
    `[${words.other}](${pageOf(pack.id, other).split("/").at(-1)})`,
    words.intro,
    factions.map((faction) => `[${texts[`faction.${faction}`]}](#${anchor(faction)})`).join(" · "),
    `## ${words.rules}`,
    [...words.ranks, words.whole.replace("{fighters}", fighters).replace("{gems}", gems)]
      .map((line) => `- ${line}`)
      .join("\n"),
    ...factions.map(section),
  ].join("\n\n")}\n`;
}
