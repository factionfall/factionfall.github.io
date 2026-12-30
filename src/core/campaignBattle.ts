// The battle of a chapter: who fights in it on both sides, after everything that was done before, and what is left of it afterwards.
import type { AllyDef, CampaignDef, ChapterDef } from "../story/campaign.ts";
import type { BattleSideDef } from "../story/types.ts";
import { battleGame } from "./battle/fromStory.ts";
import { type BattleState, findSquad, type SquadId, squadOf } from "./battle/state.ts";
import { actOf, type CampaignState, companyOf, holds, tallyOf, wonIn } from "./campaign.ts";
import { fromOffset } from "./hex.ts";
import { createRng, seedRng } from "./rng.ts";
import type { Rules } from "./rules.ts";
import type { GameState } from "./state.ts";

/** With fewer than that nobody stays behind. */
export const FEWEST = 3;

/** Who stays behind this time. */
export function absentIn(state: CampaignState, { battle, needs = [] }: ChapterDef): readonly string[] {
  const { squads } = battle.attacker;
  const away = squads.flatMap(({ who }) =>
    who !== undefined && state.hurt.includes(who) && !needs.includes(who) ? [who] : [],
  );
  return squads.length - away.length < Math.min(FEWEST, squads.length) ? [] : away;
}

/** Whom the company meets: that can depend on everything that was done before. */
function defenderOf(def: CampaignDef, state: CampaignState, chapter: ChapterDef): BattleSideDef {
  const { battle, instead = [], more = [], tallied } = chapter;
  const { faction, squads } =
    instead.find(({ when }) => holds(def, state, when))?.defender ?? battle.defender;
  const act = actOf(def, chapter.id);
  const all = [...squads, ...more.slice(0, act ? wonIn(act, state) : 0)];
  return {
    faction,
    squads: tallied ? all.slice(0, Math.max(tallied.least, Math.floor(state.tally / tallied.every))) : all,
  };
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
  const defender = defenderOf(def, state, chapter);
  const alone = battleGame(
    rules,
    { ...battle, id, attacker: { ...battle.attacker, squads }, defender },
    {
      controllers: { [battle.attacker.faction]: "human", [defender.faction]: "ai" },
      difficulty: state.difficulty,
      // Another go shall not be the same battle again
      seed: createRng(seedRng(state.seed, `${id} ${state.lost}`)).int(2 ** 32),
    },
  );
  const friends = (chapter.allies?.squads ?? []).filter(({ when }) => holds(def, state, when));
  const game = withAllies(rules, alone, squads.length, friends, chapter.allies?.round ?? 0);
  // The ids that battleGame() gives, in the order of the list
  const named = (list: readonly { readonly who?: string }[], prefix: string) =>
    list.flatMap(({ who }, index): [SquadId, string][] => (who ? [[`${prefix}${index + 1}`, who]] : []));
  return { game, called: new Map([...named([...squads, ...friends], "a"), ...named(defender.squads, "d")]) };
}

/** On their way from the beginning, and everybody knows it. */
function withAllies(
  rules: Rules,
  game: GameState,
  own: number,
  friends: readonly AllyDef[],
  from: number,
): GameState {
  if (!game.battle || friends.length === 0) return game;
  const squads = friends.map(({ unit }, index) =>
    // Where they arrive is only decided then
    squadOf(rules, "attacker", { id: `a${own + index + 1}`, unit, hex: fromOffset(0, 0) }),
  );
  return { ...game, battle: { ...game.battle, reserves: { from, squads } } };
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
  const { called, game } = chapterBattle(rules, def, state, chapter);
  const done = [...state.done, chapter.id];
  const members = new Set(companyOf(rules, def, { ...state, done }).map(({ person }) => person.id));
  const hurt = [...called].flatMap(([squad, who]) =>
    members.has(who) && !findSquad(battle, squad)?.health ? [who] : [],
  );
  // Of those who were there from the beginning: whoever was called up during the battle was dead before
  const routed = (game.battle?.squads ?? []).filter(
    ({ id, side }) => side === "defender" && !findSquad(battle, id)?.health,
  ).length;
  const tally = state.tally + (tallyOf(def, state) === null ? 0 : routed);
  return { ...state, done, hurt, lost: 0, tally };
}
