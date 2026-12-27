// Where puzzles are built: a board of hexes to tap, and above it what goes on them.
import type { Side } from "../core/battle/state.ts";
import { COLUMNS, HEIGHTS, isPlayable, MOST, type PuzzleDraft, placeOf } from "../core/puzzleDraft.ts";
import { terrainDef, unitDef } from "../core/rules.ts";
import { storyText, t } from "../i18n/i18n.ts";
import type { LadderDef, StoryPack } from "../story/types.ts";
import { unitName } from "./battle/names.ts";
import { button, sureButton } from "./button.ts";
import { el } from "./el.ts";
import { puzzlesHash } from "./route.ts";
import type { UnitPicture } from "./world/worldInfo.ts";

/** In the order of DIRECTIONS (core/hex.ts), as the board here lies. */
const ARROWS = ["→", "↗", "↖", "←", "↙", "↘"];

const TOOLS = ["ground", "height", "obstacle", "attacker", "defender", "clear"] as const;
export type Tool = (typeof TOOLS)[number];

/** What a tap puts on the board. `template`: id of the puzzle to begin with, empty = none. */
export type Hand = {
  readonly tool: Tool;
  readonly terrain: string;
  readonly obstacle: string;
  readonly units: Readonly<Record<Side, string>>;
  /** Null = unhurt. */
  readonly health: Readonly<Record<Side, number | null>>;
  readonly template: string;
};

export type OnBench = {
  readonly tap: (at: number) => void;
  readonly hand: (change: Partial<Hand>) => void;
  readonly faction: (side: Side, faction: string) => void;
  readonly begin: () => void;
  readonly play: () => void;
};

export function benchScreen(
  story: StoryPack,
  def: LadderDef,
  {
    draft,
    hand,
    full,
    share,
    templates,
  }: {
    readonly draft: PuzzleDraft;
    readonly hand: Hand;
    /** The last tap wanted one more than this side can have. */
    readonly full: boolean;
    /** Null as long as the author has not solved it. */
    readonly share: HTMLElement | null;
    readonly templates: readonly string[];
  },
  picture: UnitPicture,
  on: OnBench,
): HTMLElement {
  const ready = isPlayable(draft);
  const state = share
    ? [el("p", {}, t("bench.solved")), share]
    : [el("p", { class: "muted" }, t(ready ? "bench.unsolved" : "bench.missing"))];
  const status = el("section", { attrs: { role: "status" } }, ...state);
  const begin = sureButton(t("bench.begin"), t("bench.sure"), on.begin);
  return el(
    "div",
    { class: "setup-screen" },
    el(
      "header",
      { class: "setup-header" },
      el("a", { class: "button", attrs: { href: puzzlesHash(story.id) } }, t("puzzles.back")),
      el("h1", {}, t("bench.title")),
      ...(ready ? [button(t("bench.try"), on.play, "primary")] : []),
    ),
    // In sight at once for whoever comes back from solving it
    ...(share ? [status] : [el("p", {}, t("bench.intro"))]),
    el(
      "div",
      { class: "bench" },
      el(
        "section",
        { class: "bench-hand", attrs: { "aria-label": t("bench.tools") } },
        el("div", { class: "camp-ways" }, ...TOOLS.map((tool) => toolButton(tool, hand, on))),
        ...options(story, def, draft, hand, full, on),
      ),
      board(story, draft, picture, on.tap),
    ),
    ...(share ? [] : [status]),
    el(
      "section",
      { class: "bench-line" },
      choice(
        t("bench.template"),
        [
          ["", t("bench.empty")],
          ...templates.map((id) => [id, storyText(story.texts, `battle.${id}`)] as const),
        ],
        hand.template,
        (template) => on.hand({ template }),
      ),
      begin,
    ),
  );
}

function toolButton(tool: Tool, hand: Hand, on: OnBench): HTMLElement {
  const text = t(`bench.${tool}`);
  const element = button(text, () => on.hand({ tool }));
  element.setAttribute("aria-label", text);
  element.setAttribute("aria-pressed", String(tool === hand.tool));
  return element;
}

function options(
  story: StoryPack,
  def: LadderDef,
  draft: PuzzleDraft,
  hand: Hand,
  full: boolean,
  on: OnBench,
): HTMLElement[] {
  const named = (kind: string) => (id: string) => [id, storyText(story.texts, `${kind}.${id}`)] as const;
  const { tool } = hand;
  if (tool === "height") return [el("p", { class: "muted" }, t("bench.heightInfo"))];
  if (tool === "clear") return [el("p", { class: "muted" }, t("bench.clearInfo"))];
  if (tool === "ground") {
    const all = story.terrain.map(({ id }) => [id, groundName(story, id)] as const);
    return [choice(t("bench.ground"), all, hand.terrain, (terrain) => on.hand({ terrain }))];
  }
  if (tool === "obstacle") {
    const all = (story.obstacles ?? []).map(({ id }) => id).map(named("obstacle"));
    return [choice(t("bench.obstacle"), all, hand.obstacle, (obstacle) => on.hand({ obstacle }))];
  }
  const { faction, squads } = draft.sides[tool];
  const unit = hand.units[tool];
  const most = unitDef(story, unit).health;
  const health = el("input", {
    attrs: {
      ...{ type: "number", name: "health", inputmode: "numeric", min: 1, max: most },
      value: Math.min(most, hand.health[tool] ?? most),
    },
    on: {
      change: () => {
        const wished = Math.trunc(Number(health.value));
        const value = wished >= 1 && wished < most ? wished : null;
        health.value = String(value ?? most);
        on.hand({ health: { ...hand.health, [tool]: value } });
      },
    },
  });
  return [
    choice(t("bench.faction"), Object.keys(def.armies).map(named("faction")), faction, (wished) =>
      on.faction(tool, wished),
    ),
    choice(
      t("bench.unit"),
      (def.armies[faction] ?? []).map((id) => [id, unitName(story, id)] as const),
      unit,
      (wished) =>
        on.hand({
          units: { ...hand.units, [tool]: wished },
          health: { ...hand.health, [tool]: null },
        }),
    ),
    el("label", { class: "bench-line" }, t("bench.health", { most }), health),
    full
      ? el("p", { attrs: { role: "alert" } }, t("bench.full", { most: MOST[tool] }))
      : el("p", { class: "muted" }, t("bench.count", { count: squads.length, most: MOST[tool] })),
  ];
}

const arrowOf = (story: StoryPack, terrain: string): string =>
  ARROWS[terrainDef(story, terrain).flows?.to ?? -1] ?? "";

/** Currents share a name and differ in where they lead. */
const groundName = (story: StoryPack, terrain: string): string =>
  `${storyText(story.texts, `terrain.${terrain}`)} ${arrowOf(story, terrain)}`.trim();

function choice(
  label: string,
  entries: readonly (readonly [value: string, text: string])[],
  chosen: string,
  onChoose: (value: string) => void,
): HTMLElement {
  const select = el(
    "select",
    { attrs: { "aria-label": label }, on: { change: () => onChoose(select.value) } },
    ...entries.map(([value, text]) => el("option", { attrs: { value, selected: value === chosen } }, text)),
  );
  return el("label", { class: "bench-line" }, label, select);
}

function board(
  story: StoryPack,
  draft: PuzzleDraft,
  picture: UnitPicture,
  onTap: (at: number) => void,
): HTMLElement {
  const { terrain: colours } = story.look.theme;
  const spots = draft.fields.map(({ terrain, height }, at) => {
    const { column, row } = placeOf(at);
    const obstacle = draft.obstacles[at];
    const sign = `${arrowOf(story, terrain)}${height > 0 ? `▲${height}` : ""}`;
    const side = (["attacker", "defender"] as const).find((one) =>
      draft.sides[one].squads.some((squad) => squad.at === at),
    );
    const squad = side && draft.sides[side].squads.find((one) => one.at === at);
    const name = obstacle && storyText(story.texts, `obstacle.${obstacle}`);
    const content = [
      groundName(story, terrain),
      ...(height > 0 ? [t("field.height", { height })] : []),
      ...(name ? [name] : []),
      ...(squad && side ? [`${t(`bench.${side}`)}: ${unitName(story, squad.unit)}, ${squad.health}`] : []),
    ].join(", ");
    const face = squad && side ? picture(squad.unit, draft.sides[side].faction) : null;
    return el(
      "button",
      {
        class: ["spot", row % 2 === 1 ? "odd" : "", side ?? ""].join(" ").trim(),
        attrs: {
          ...{ type: "button", title: content, "aria-description": content },
          "aria-label": t("bench.place", { column: column + 1, row: row + 1 }),
        },
        vars: {
          ...{ "--column": String(column), "--row": String(row) },
          "--ground": colours[terrain]?.fill ?? "transparent",
          "--light": String(height / (HEIGHTS - 1)),
        },
        on: { click: () => onTap(at) },
      },
      ...(face ? [face] : []),
      ...(squad ? [el("b", {}, String(squad.health))] : []),
      ...(name ? [el("span", {}, name)] : []),
      ...(sign && !squad && !name ? [el("small", {}, sign)] : []),
    );
  });
  return el(
    "div",
    {
      class: "bench-board",
      vars: { "--columns": String(COLUMNS), "--rows": String(draft.fields.length / COLUMNS) },
      attrs: { role: "group", "aria-label": t("bench.board") },
    },
    ...spots,
  );
}
