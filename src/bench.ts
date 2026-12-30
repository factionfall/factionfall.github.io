// Puzzles that people build themselves and pass on: remembers what is on the bench and whether its author has solved it. Belongs to
// the entry point, like puzzles.ts.
import type { BattleFrame, OpenBattle } from "./battle.ts";
import type { Side } from "./core/battle/state.ts";
import { puzzleCode, readPuzzle } from "./core/puzzleCode.ts";
import {
  clearAt,
  draftGame,
  draftOf,
  emptyDraft,
  isPlayable,
  type PuzzleDraft,
  putObstacle,
  putSquad,
  raise,
  setGround,
  withFaction,
} from "./core/puzzleDraft.ts";
import { t } from "./i18n/i18n.ts";
import { ladderPicture } from "./ladder.ts";
import type { Models } from "./models.ts";
import { homeLink, passOn } from "./platform/passOn.ts";
import { readSetting, writeSetting } from "./platform/settings.ts";
import { dayFrom } from "./platform/today.ts";
import { playBattle } from "./singleBattle.ts";
import type { LadderDef, StoryPack } from "./story/types.ts";
import { benchScreen, type Hand } from "./ui/benchScreen.ts";
import { button } from "./ui/button.ts";
import { puzzlesOf } from "./ui/practiceScreen.ts";
import { recommendRow } from "./ui/recommendRow.ts";
import { brokenRiddle, type DailyRiddle, riddleScreen } from "./ui/riddleScreen.ts";
import { riddleHash } from "./ui/route.ts";

/** `solved`: the code that its author has solved. Any change makes it another one. */
type Bench = { readonly draft: PuzzleDraft; readonly solved: string | null };

/** Also here, because a browser may forbid storage. By story. */
const benches = new Map<string, Bench>();
/** Only as long as the page is open. */
const hands = new Map<string, Hand>();
const solvedRiddles = new Set<string>();
/** The last tap wanted one more than a side can have. Said once. */
let refused = false;

function benchOf(story: StoryPack, def: LadderDef): Bench {
  const known = benches.get(story.id);
  if (known) return known;
  try {
    const stored: unknown = JSON.parse(readSetting("bench") ?? "null");
    const { [story.id]: own } = (stored ?? {}) as Record<string, { code?: unknown; solved?: unknown }>;
    const read = typeof own?.code === "string" ? readPuzzle(story, def, own.code) : null;
    // Whoever changed in the meantime may have made it impossible
    if (read) return { draft: read.draft, solved: typeof own?.solved === "string" ? own.solved : null };
  } catch {
    // Nothing is on the bench yet
  }
  return { draft: emptyDraft(story, def), solved: null };
}

function keep(story: StoryPack, bench: Bench): void {
  benches.set(story.id, bench);
  let others: object = {};
  try {
    const stored: unknown = JSON.parse(readSetting("bench") ?? "null");
    if (typeof stored === "object" && stored !== null) others = stored;
  } catch {
    // Unreadable: begins anew
  }
  const own = { code: puzzleCode(story, bench.draft), solved: bench.solved };
  writeSetting("bench", JSON.stringify({ ...others, [story.id]: own }));
}

function handOf(story: StoryPack, def: LadderDef, { sides }: PuzzleDraft): Hand {
  const known = hands.get(story.id);
  const unitOf = (side: Side) => {
    const army = def.armies[sides[side].faction] ?? [];
    return army.find((unit) => unit === known?.units[side]) ?? army[0] ?? "";
  };
  return {
    tool: "ground",
    terrain: story.terrain[0]?.id ?? "",
    obstacle: story.obstacles?.[0]?.id ?? "",
    health: { attacker: null, defender: null },
    template: "",
    ...known,
    units: { attacker: unitOf("attacker"), defender: unitOf("defender") },
  };
}

/** `redraw` shows this anew. */
export function openBench(
  story: StoryPack,
  def: LadderDef,
  models: Models | null,
  { redraw, onPlay }: { readonly redraw: () => void; readonly onPlay: () => void },
): HTMLElement {
  const full = refused;
  refused = false;
  const bench = benchOf(story, def);
  const { draft } = bench;
  const hand = handOf(story, def, draft);
  const change = (next: PuzzleDraft) => {
    keep(story, { ...bench, draft: next });
    redraw();
  };
  const templates = puzzlesOf(story).filter((battle) => draftOf(story, def, battle));
  const code = puzzleCode(story, draft);
  return benchScreen(
    story,
    def,
    {
      ...{ draft, hand, full },
      share: bench.solved === code ? shareRow(story, code) : null,
      templates: templates.map(({ id }) => id),
    },
    ladderPicture(story, models),
    {
      tap(at) {
        const next = afterTap(story, draft, hand, at);
        if (next) return change(next);
        refused = true;
        redraw();
      },
      hand(changed) {
        hands.set(story.id, { ...hand, ...changed });
        redraw();
      },
      faction: (side, faction) => change(withFaction(story, def, draft, side, faction)),
      begin() {
        const template = templates.find(({ id }) => id === hand.template);
        change((template && draftOf(story, def, template)) ?? emptyDraft(story, def));
      },
      play: onPlay,
    },
  );
}

/** Null: one more than this side can have. */
function afterTap(story: StoryPack, draft: PuzzleDraft, hand: Hand, at: number): PuzzleDraft | null {
  const { tool, terrain, obstacle, units, health } = hand;
  switch (tool) {
    case "ground":
      return setGround(story, draft, at, terrain);
    case "height":
      return raise(draft, at);
    case "obstacle":
      return obstacle ? putObstacle(story, draft, at, obstacle) : draft;
    case "clear":
      return clearAt(draft, at);
    default:
      return putSquad(story, draft, tool, {
        ...{ unit: units[tool], at },
        health: health[tool] ?? Number.MAX_SAFE_INTEGER,
      });
  }
}

function shareRow(story: StoryPack, code: string): HTMLElement {
  const url = homeLink() + riddleHash(story.id, code);
  const text = t("bench.message");
  const onShare = () => passOn({ title: t("riddle.title"), text, url, copy: `${text} ${url}` });
  return recommendRow(url, onShare, t("bench.share"));
}

type Frame = Pick<BattleFrame, "onError"> & {
  readonly models: Models | null;
  /** Back to the screen before, after a victory and on the way out. */
  readonly onLeave: () => void;
  readonly onAgain: () => void;
};

export function playBench(story: StoryPack, def: LadderDef, frame: Frame): OpenBattle {
  const { draft } = benchOf(story, def);
  const texts = { title: t("bench.title"), back: t("bench.back"), done: t("bench.toBuild") };
  return play(story, draft, texts, frame, () => keep(story, { draft, solved: puzzleCode(story, draft) }));
}

export function openRiddle(
  story: StoryPack,
  def: LadderDef,
  code: string,
  daily: DailyRiddle | undefined,
  on: { readonly start: () => void; readonly change: () => void },
): HTMLElement {
  const read = readPuzzle(story, def, code);
  if (!read || !isPlayable(read.draft)) return brokenRiddle(story, dayFrom(code) !== null);
  const { sides, obstacles } = benchOf(story, def).draft;
  const busy = [sides.attacker.squads, sides.defender.squads, Object.keys(obstacles)];
  const overwrites = busy.some(({ length }) => length > 0);
  return riddleScreen(
    story,
    { ...read, solved: daily?.solved ?? solvedRiddles.has(code), overwrites, ...(daily && { daily }) },
    {
      start: on.start,
      change() {
        keep(story, { draft: read.draft, solved: null });
        on.change();
      },
    },
  );
}

export function playRiddle(
  story: StoryPack,
  def: LadderDef,
  code: string,
  { title, onSolved, ...frame }: Frame & { readonly title: string; readonly onSolved: () => void },
): OpenBattle {
  const read = readPuzzle(story, def, code);
  if (!read) throw new Error("This puzzle cannot be read");
  const texts = { title, back: t("practice.leave"), done: t("ladder.done") };
  return play(story, read.draft, texts, frame, () => {
    solvedRiddles.add(code);
    onSolved();
  });
}

function play(
  story: StoryPack,
  draft: PuzzleDraft,
  { title, back, done }: { readonly title: string; readonly back: string; readonly done: string },
  { onLeave, onAgain, ...frame }: Frame,
  onSolved: () => void,
): OpenBattle {
  let won = false;
  return playBattle(
    story,
    draftGame(story, draft),
    {
      ...{ ...frame, title, done, lost: t("puzzles.again") },
      back: button(back, onLeave),
      onDone: () => (won ? onLeave() : onAgain()),
    },
    ({ winner }) => {
      won = winner === "attacker";
      if (won) onSolved();
    },
  );
}
