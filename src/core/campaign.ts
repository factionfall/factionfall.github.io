// The course of a story told in battles (GAME_DESIGN §6): which chapter comes next, who fights in it, and what is left of it
// afterwards. The battles themselves know nothing of it.
import type {
  ActDef,
  AllyDef,
  CampaignDef,
  ChapterDef,
  ConditionDef,
  LineDef,
  PersonDef,
  TalkDef,
} from "../story/campaign.ts";
import type { BattleSideDef } from "../story/types.ts";
import { battleGame } from "./battle/fromStory.ts";
import { type BattleState, findSquad, type SquadId, squadOf } from "./battle/state.ts";
import { fromOffset } from "./hex.ts";
import { createRng, seedRng } from "./rng.ts";
import { type Rules, unitDef } from "./rules.ts";
import { DIFFICULTIES, type Difficulty, type GameState } from "./state.ts";

/** Plain JSON, kept between two battles. Only what was done: everything else follows from it. */
export type CampaignState = {
  readonly campaign: string;
  readonly difficulty: Difficulty;
  /** Unsigned 32-bit integer: decides the luck in the battles. */
  readonly seed: number;
  /** Chapters won, in this order. */
  readonly done: readonly string[];
  /** Conversations that are over, see `Talk`. */
  readonly heard: readonly string[];
  /** What was chosen, by choice. */
  readonly choices: Readonly<Record<string, string>>;
  /** What somebody has become, one for each time they rose. */
  readonly forms: Readonly<Record<string, readonly string[]>>;
  /** Who fell in the last victory and misses the next battle. */
  readonly hurt: readonly string[];
  /** Defeats since the last victory. */
  readonly lost: number;
  /** How many the company has routed since that counts (`ActDef.turn`). */
  readonly tally: number;
};

export type Talk = {
  /** "<chapter>.before", "<chapter>.after", "<chapter>.fire" or "<act>.turn". */
  readonly id: string;
  /** `text`: the number in the key of the text, whichever lines are left out. */
  readonly lines: readonly (LineDef & { readonly text: number })[];
  readonly choice: TalkDef["choice"] | null;
  /** Options of the choice that cannot be taken. */
  readonly closed: readonly string[];
};

export type Companion = {
  readonly person: PersonDef;
  readonly unit: string;
  readonly hurt: boolean;
  /** What they can become now, empty if nothing. */
  readonly rises: readonly string[];
};

export const findCampaign = (rules: Pick<Rules, "campaigns">, id: string): CampaignDef | null =>
  rules.campaigns?.find((campaign) => campaign.id === id) ?? null;

export const startCampaign = (
  { id }: CampaignDef,
  { difficulty, seed }: Pick<CampaignState, "difficulty" | "seed">,
): CampaignState => ({
  ...{ campaign: id, difficulty, seed, done: [], heard: [] },
  ...{ choices: {}, forms: {}, hurt: [], lost: 0, tally: 0 },
});

const chaptersOf = (def: CampaignDef): readonly ChapterDef[] => def.acts.flatMap(({ chapters }) => chapters);

export const chapterOf = (def: CampaignDef, id: string): ChapterDef | null =>
  chaptersOf(def).find((chapter) => chapter.id === id) ?? null;

export const actOf = (def: CampaignDef, chapter: string): ActDef | undefined =>
  def.acts.find(({ chapters }) => chapters.some(({ id }) => id === chapter));

export const wonIn = ({ chapters }: ActDef, { done }: Pick<CampaignState, "done">): number =>
  chapters.filter(({ id }) => done.includes(id)).length;

/** Whether that was done before. Without a condition: yes. */
export function holds(
  def: CampaignDef,
  { choices, done }: Pick<CampaignState, "choices" | "done">,
  condition: ConditionDef | undefined,
): boolean {
  if (!condition) return true;
  if ("choice" in condition) return choices[condition.choice] === condition.is;
  const chapters = actOf(def, condition.left)?.chapters ?? [];
  return chapters.find(({ id }) => !done.includes(id))?.id === condition.left;
}

/** How many the company has routed. Null as long as nobody knows that it counts. */
export function tallyOf({ acts }: CampaignDef, state: Pick<CampaignState, "done" | "tally">): number | null {
  const counts = acts.some((act) => act.turn?.tallies && wonIn(act, state) >= act.turn.after);
  return counts ? state.tally : null;
}

/** The act that is being played, what can be played in it, and how much of that is needed. Null once the story is over. */
export function nowIn(
  def: CampaignDef,
  { done }: Pick<CampaignState, "done">,
): { readonly act: string; readonly open: readonly ChapterDef[]; readonly left: number } | null {
  for (const { id: act, chapters, visits } of def.acts) {
    const left = chapters.filter(({ id }) => !done.includes(id));
    const needed = (visits ?? chapters.length) - (chapters.length - left.length);
    if (needed <= 0) continue;
    return { act, open: visits === undefined ? left.slice(0, 1) : left, left: needed };
  }
  return null;
}

/** How the story ended, once everything is over: what was chosen last. */
export const endingOf = (def: CampaignDef, state: Pick<CampaignState, "done" | "choices">): string | null =>
  def.epilogue === undefined || nowIn(def, state) ? null : (state.choices[def.epilogue] ?? null);

/** Back to the last choice: nobody has to fight everything again to see how else it could have ended. */
export function reconsider(def: CampaignDef, state: CampaignState): CampaignState {
  const last = `${state.done.at(-1)}.after`;
  const choices = Object.fromEntries(Object.entries(state.choices).filter(([id]) => id !== def.epilogue));
  return { ...state, choices, heard: state.heard.filter((id) => id !== last) };
}

/** What is said now: first about the last battle, then before `next`, once somebody has chosen it. Null: nothing. */
export function talkNow(def: CampaignDef, state: CampaignState, next: string | null = null): Talk | null {
  const last = state.done.at(-1);
  return (
    (last === undefined ? null : (talkOf(def, state, last, "after") ?? turnOf(def, state, last))) ??
    (next === null ? null : talkOf(def, state, next, "before"))
  );
}

/** What somebody would tell at the fire, until the next battle is won. */
export function fireTalk(def: CampaignDef, state: CampaignState): Talk | null {
  const last = state.done.at(-1);
  return last === undefined ? null : talkOf(def, state, last, "fire");
}

function turnOf(def: CampaignDef, state: CampaignState, last: string): Talk | null {
  const act = actOf(def, last);
  if (!act?.turn || wonIn(act, state) < act.turn.after) return null;
  return talkFrom(def, state, `${act.id}.turn`, act.turn.talk);
}

const talkOf = (
  def: CampaignDef,
  state: CampaignState,
  chapter: string,
  when: "before" | "after" | "fire",
): Talk | null => talkFrom(def, state, `${chapter}.${when}`, chapterOf(def, chapter)?.[when]);

function talkFrom(
  def: CampaignDef,
  state: CampaignState,
  id: string,
  talk: TalkDef | undefined,
): Talk | null {
  if (!talk || state.heard.includes(id)) return null;
  const { choice = null } = talk;
  const lines = talk.lines
    .map((line, index) => ({ ...line, text: index + 1 }))
    .filter(({ when }) => holds(def, state, when));
  const closed = Object.entries(choice?.needs ?? {}).flatMap(([option, { least, of }]) =>
    of.filter((one) => holds(def, state, one)).length < least ? [option] : [],
  );
  return { id, lines, choice, closed };
}

/** The conversation is over. `chosen`: needed if there was something to choose. */
export function hear(state: CampaignState, { id, choice, closed }: Talk, chosen?: string): CampaignState {
  const heard = state.heard.includes(id) ? state.heard : [...state.heard, id];
  if (!choice) return { ...state, heard };
  if (chosen === undefined || !choice.options.includes(chosen) || closed.includes(chosen))
    throw new Error(`"${id}" needs a choice`);
  return { ...state, heard, choices: { ...state.choices, [choice.id]: chosen } };
}

/** Everybody who goes along by now. */
export function companyOf(rules: Rules, def: CampaignDef, state: CampaignState): readonly Companion[] {
  const joined = state.done.flatMap((id) => chapterOf(def, id)?.joins ?? []);
  const members = new Set([...def.company, ...joined]);
  return def.people
    .filter(({ id }) => members.has(id))
    .map((person) => {
      const unit = unitOf(state, person);
      const due = state.done.filter((id) => chapterOf(def, id)?.rises?.includes(person.id)).length;
      const ready = (state.forms[person.id]?.length ?? 0) < due;
      return {
        ...{ person, unit, hurt: state.hurt.includes(person.id) },
        rises: ready ? (unitDef(rules, unit).evolves?.to ?? []) : [],
      };
    });
}

const unitOf = ({ forms }: Pick<CampaignState, "forms">, { id, unit }: PersonDef): string =>
  forms[id]?.at(-1) ?? unit;

export function riseTo(
  rules: Rules,
  def: CampaignDef,
  state: CampaignState,
  id: string,
  unit: string,
): CampaignState {
  const companion = companyOf(rules, def, state).find(({ person }) => person.id === id);
  if (!companion?.rises.includes(unit)) throw new Error(`"${id}" cannot become "${unit}" now`);
  return { ...state, forms: { ...state.forms, [id]: [...(state.forms[id] ?? []), unit] } };
}

/** What is offered after a defeat: nobody shall miss the end of a story because of one battle. Null: it is as easy as it gets. */
export function easier({ difficulty }: Pick<CampaignState, "difficulty">): Difficulty | null {
  return DIFFICULTIES[DIFFICULTIES.indexOf(difficulty) - 1] ?? null;
}

/** From storage: null if it is not (or no longer) a state of this campaign. */
export function readCampaign(rules: Rules, def: CampaignDef, stored: unknown): CampaignState | null {
  const state = stored as Partial<CampaignState> | null;
  if (typeof state !== "object" || state === null || state.campaign !== def.id) return null;
  const { difficulty, seed, lost, tally } = state;
  if (!difficulty || !DIFFICULTIES.includes(difficulty) || !isCount(seed) || seed >= 2 ** 32) return null;
  const begun = {
    ...startCampaign(def, { difficulty, seed }),
    lost: isCount(lost) ? lost : 0,
    tally: isCount(tally) ? tally : 0,
  };
  // Only as far as it can have gone like this
  let done: readonly string[] = [];
  for (const id of texts(state.done))
    if (nowIn(def, { done })?.open.some((chapter) => chapter.id === id)) done = [...done, id];
  const read = {
    ...begun,
    done,
    heard: texts(state.heard),
    choices: Object.fromEntries(
      Object.entries(state.choices ?? {}).filter(([, chosen]) => typeof chosen === "string"),
    ),
  };
  const known = new Set(def.people.map(({ id }) => id));
  let army: CampaignState = { ...read, hurt: texts(state.hurt).filter((id) => known.has(id)) };
  for (const [id, forms] of Object.entries(state.forms ?? {})) {
    for (const unit of texts(forms)) {
      const one = companyOf(rules, def, army).find(({ person }) => person.id === id);
      if (one?.rises.includes(unit)) army = riseTo(rules, def, army, id, unit);
    }
  }
  return army;
}

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;
const texts = (value: unknown): readonly string[] =>
  Array.isArray(value) ? value.filter((one): one is string => typeof one === "string") : [];
