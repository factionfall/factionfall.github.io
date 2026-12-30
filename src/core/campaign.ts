// The course of a story told in battles (GAME_DESIGN §6): which chapter comes next, who fights in it, and what is left of it
// afterwards. The battles themselves know nothing of it.
import type { CampaignDef, ChapterDef, LineDef, PersonDef, TalkDef } from "../story/campaign.ts";
import { battleGame } from "./battle/fromStory.ts";
import { type BattleState, findSquad, type SquadId } from "./battle/state.ts";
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
};

export type Talk = {
  /** "<chapter>.before", "<chapter>.after" or "<chapter>.fire". */
  readonly id: string;
  /** `text`: the number in the key of the text, whichever lines are left out. */
  readonly lines: readonly (LineDef & { readonly text: number })[];
  readonly choice: TalkDef["choice"] | null;
};

export type Companion = {
  readonly person: PersonDef;
  readonly unit: string;
  readonly hurt: boolean;
  /** What they can become now, empty if nothing. */
  readonly rises: readonly string[];
};

/** With fewer than that nobody stays behind. */
export const FEWEST = 3;

export const findCampaign = (rules: Pick<Rules, "campaigns">, id: string): CampaignDef | null =>
  rules.campaigns?.find((campaign) => campaign.id === id) ?? null;

export const startCampaign = (
  { id }: CampaignDef,
  { difficulty, seed }: Pick<CampaignState, "difficulty" | "seed">,
): CampaignState => ({
  ...{ campaign: id, difficulty, seed, done: [], heard: [] },
  ...{ choices: {}, forms: {}, hurt: [], lost: 0 },
});

const chaptersOf = (def: CampaignDef): readonly ChapterDef[] => def.acts.flatMap(({ chapters }) => chapters);

export const chapterOf = (def: CampaignDef, id: string): ChapterDef | null =>
  chaptersOf(def).find((chapter) => chapter.id === id) ?? null;

/** The act that is being played, and what can be played in it. Null once the story is over. */
export function nowIn(
  def: CampaignDef,
  { done }: Pick<CampaignState, "done">,
): { readonly act: string; readonly open: readonly ChapterDef[] } | null {
  for (const { id: act, chapters, visits } of def.acts) {
    const left = chapters.filter(({ id }) => !done.includes(id));
    if (chapters.length - left.length >= (visits ?? chapters.length)) continue;
    return { act, open: visits === undefined ? left.slice(0, 1) : left };
  }
  return null;
}

/** What is said now: first about the last battle, then before `next`, once somebody has chosen it. Null: nothing. */
export function talkNow(def: CampaignDef, state: CampaignState, next: string | null = null): Talk | null {
  const last = state.done.at(-1);
  return (
    (last === undefined ? null : talkOf(def, state, last, "after")) ??
    (next === null ? null : talkOf(def, state, next, "before"))
  );
}

/** What somebody would tell at the fire, until the next battle is won. */
export function fireTalk(def: CampaignDef, state: CampaignState): Talk | null {
  const last = state.done.at(-1);
  return last === undefined ? null : talkOf(def, state, last, "fire");
}

function talkOf(
  def: CampaignDef,
  { heard, choices }: CampaignState,
  chapter: string,
  when: "before" | "after" | "fire",
): Talk | null {
  const id = `${chapter}.${when}`;
  const talk = chapterOf(def, chapter)?.[when];
  if (!talk || heard.includes(id)) return null;
  const lines = talk.lines
    .map((line, index) => ({ ...line, text: index + 1 }))
    .filter((line) => !line.when || choices[line.when.choice] === line.when.is);
  return { id, lines, choice: talk.choice ?? null };
}

/** The conversation is over. `chosen`: needed if there was something to choose. */
export function hear(state: CampaignState, { id, choice }: Talk, chosen?: string): CampaignState {
  const heard = state.heard.includes(id) ? state.heard : [...state.heard, id];
  if (!choice) return { ...state, heard };
  if (chosen === undefined || !choice.options.includes(chosen)) throw new Error(`"${id}" needs a choice`);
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

/** Who stays behind this time. */
export function absentIn(state: CampaignState, { battle, needs = [] }: ChapterDef): readonly string[] {
  const { squads } = battle.attacker;
  const away = squads.flatMap(({ who }) =>
    who !== undefined && state.hurt.includes(who) && !needs.includes(who) ? [who] : [],
  );
  return squads.length - away.length < Math.min(FEWEST, squads.length) ? [] : away;
}

/** The battle of a chapter. `called`: who the squads are, by id. */
export function chapterBattle(
  rules: Rules,
  def: CampaignDef,
  state: CampaignState,
  chapter: ChapterDef,
): { readonly game: GameState; readonly called: ReadonlyMap<SquadId, string> } {
  const { id, battle } = chapter;
  const away = absentIn(state, chapter);
  const members = new Map(companyOf(rules, def, state).map((one) => [one.person.id, one.unit]));
  const squads = battle.attacker.squads
    .filter(({ who }) => who === undefined || !away.includes(who))
    .map((squad) => ({ ...squad, unit: members.get(squad.who ?? "") ?? squad.unit }));
  const game = battleGame(
    rules,
    { ...battle, id, attacker: { ...battle.attacker, squads } },
    {
      controllers: { [battle.attacker.faction]: "human", [battle.defender.faction]: "ai" },
      difficulty: state.difficulty,
      // Another go shall not be the same battle again
      seed: createRng(seedRng(state.seed, `${id} ${state.lost}`)).int(2 ** 32),
    },
  );
  // The ids that battleGame() gives, in the order of the list
  const named = (list: readonly { readonly who?: string }[], prefix: string) =>
    list.flatMap(({ who }, index): [SquadId, string][] => (who ? [[`${prefix}${index + 1}`, who]] : []));
  return { game, called: new Map([...named(squads, "a"), ...named(battle.defender.squads, "d")]) };
}

/** A victory leads on, a defeat only to another go. Whoever fell gets up again, but not at once. */
export function afterChapter(
  rules: Rules,
  def: CampaignDef,
  state: CampaignState,
  chapter: ChapterDef,
  battle: BattleState,
): CampaignState {
  if (battle.winner !== "attacker") return { ...state, lost: state.lost + 1 };
  const { called } = chapterBattle(rules, def, state, chapter);
  const done = [...state.done, chapter.id];
  const members = new Set(companyOf(rules, def, { ...state, done }).map(({ person }) => person.id));
  const hurt = [...called].flatMap(([squad, who]) =>
    members.has(who) && !findSquad(battle, squad)?.health ? [who] : [],
  );
  return { ...state, done, hurt, lost: 0 };
}

/** What is offered after a defeat: nobody shall miss the end of a story because of one battle. Null: it is as easy as it gets. */
export function easier({ difficulty }: Pick<CampaignState, "difficulty">): Difficulty | null {
  return DIFFICULTIES[DIFFICULTIES.indexOf(difficulty) - 1] ?? null;
}

/** From storage: null if it is not (or no longer) a state of this campaign. */
export function readCampaign(rules: Rules, def: CampaignDef, stored: unknown): CampaignState | null {
  const state = stored as Partial<CampaignState> | null;
  if (typeof state !== "object" || state === null || state.campaign !== def.id) return null;
  const { difficulty, seed, lost } = state;
  if (!difficulty || !DIFFICULTIES.includes(difficulty) || !isCount(seed) || seed >= 2 ** 32) return null;
  const begun = { ...startCampaign(def, { difficulty, seed }), lost: isCount(lost) ? lost : 0 };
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
