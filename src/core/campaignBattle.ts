// The battle of a chapter: who fights in it on both sides, after everything that was done before, and what is left of it afterwards.
import type { AllyDef, CampaignDef, ChapterDef } from "../story/campaign.ts";
import type { BattleSideDef } from "../story/types.ts";
import { battleGame } from "./battle/fromStory.ts";
import {
  type BattleState,
  findSquad,
  isStanding,
  type Side,
  type Squad,
  type SquadId,
  squadOf,
} from "./battle/state.ts";
import {
  actOf,
  type CampaignState,
  companyOf,
  formOf,
  holds,
  leadersOf,
  nowIn,
  readCampaign,
  realmActOf,
  tallyOf,
  withRealm,
  wonIn,
} from "./campaign.ts";
import { fromOffset, type Hex } from "./hex.ts";
import { strengthOf } from "./ladderBalance.ts";
import { afterPlace, fightersOf, filled, lineUp, placeBattle, retreat, survivorsOf } from "./realm/fight.ts";
import { restored } from "./realm/round.ts";
import { newBand } from "./realm/start.ts";
import { type Band, changeBand, explore, isDue, ownOf, type RealmState, spotOf } from "./realm/state.ts";
import { createRng, seedRng } from "./rng.ts";
import { type Rules, unitDef } from "./rules.ts";
import type { GameState } from "./state.ts";

/** With fewer than that nobody stays behind. */
export const FEWEST = 3;
/** An army against the columns of the enemy, with its leader, and what it gets back between two of them. */
const LEAST = 4;
const BREATHER = 50;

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
  const kept = isWarded(def, state, chapter) ? all.slice(0, -1) : all;
  return {
    faction,
    squads: tallied ? kept.slice(0, Math.max(tallied.least, Math.floor(state.tally / tallied.every))) : kept,
  };
}

/** Whether walls keep the last one of this column away. */
export function isWarded(def: CampaignDef, { realm }: CampaignState, { id }: ChapterDef): boolean {
  const act = realmActOf(def);
  if (!act?.realm.columns.includes(id)) return false;
  const warding = new Set(act.realm.structures.filter(({ wards }) => wards).map((one) => one.id));
  return realm?.settlements.some(({ built }) => built.some((one) => warding.has(one))) ?? false;
}

/** The armies that could fight now, by whoever leads them. Against the columns and afterwards none of them is too small. */
export function bandsFor(rules: Rules, def: CampaignDef, state: CampaignState): readonly Band[] {
  const act = realmActOf(def);
  const { realm } = withRealm(rules, def, state);
  if (!act || !realm) return [];
  if (!isDue(act.realm, realm) && !state.done.includes(act.realm.columns.at(-1) ?? "")) return realm.bands;
  return realm.bands.map((band) => filled(rules, act.realm, band, Math.min(LEAST, act.realm.most)));
}

/** Everybody of one people, and whoever has to come along: the last of them, as somebody who is escorted has to be. */
function bandSide(
  rules: Rules,
  def: CampaignDef,
  state: CampaignState,
  { battle }: ChapterDef,
  person: string | undefined,
  against: string,
): BattleSideDef {
  const bands = bandsFor(rules, def, state);
  const band = bands.find((one) => one.person === person) ?? bands[0];
  if (!band) throw new Error("There is no army");
  const members = new Set(def.acts.flatMap(({ chapters }) => chapters.flatMap(({ joins = [] }) => joins)));
  const isOwn = (who: string | undefined) =>
    who === undefined || members.has(who) || def.company.includes(who);
  const guests = battle.attacker.squads.filter(({ who }) => !isOwn(who));
  const spots = battle.attacker.squads.filter(({ who }) => isOwn(who));
  const fighters = fightersOf(rules, band, formOf(def, state, band.person));
  return {
    faction: band.faction === against ? def.faction : band.faction,
    squads: [...lineUp(rules, battle.map, "attacker", fighters, spots, guests), ...guests],
  };
}

function companySide(
  rules: Rules,
  def: CampaignDef,
  state: CampaignState,
  chapter: ChapterDef,
): BattleSideDef {
  const { attacker } = chapter.battle;
  const away = absentIn(state, chapter);
  const members = new Map(companyOf(rules, def, state).map((one) => [one.person.id, one.unit]));
  const squads = attacker.squads
    .filter(({ who }) => who === undefined || !away.includes(who))
    .map((squad) => ({ ...squad, unit: members.get(squad.who ?? "") ?? squad.unit }));
  return { ...attacker, squads };
}

/** Another go shall not be the same battle again. */
const seedOf = (state: CampaignState, name: string): number =>
  createRng(seedRng(state.seed, `${name} ${state.lost}`)).int(2 ** 32);

/** The battle of a chapter. `called`: who the squads are, by id. `person`: whose army fights, where one does (`ChapterDef.band`). */
export function chapterBattle(
  rules: Rules,
  def: CampaignDef,
  state: CampaignState,
  chapter: ChapterDef,
  person?: string,
): { readonly game: GameState; readonly called: ReadonlyMap<SquadId, string> } {
  const { id, battle } = chapter;
  const defender = defenderOf(def, state, chapter);
  const attacker = chapter.band
    ? bandSide(rules, def, state, chapter, person, defender.faction)
    : companySide(rules, def, state, chapter);
  const { squads } = attacker;
  const alone = battleGame(
    rules,
    { ...battle, id, attacker, defender },
    {
      controllers: { [attacker.faction]: "human", [defender.faction]: "ai" },
      difficulty: state.difficulty,
      seed: seedOf(state, id),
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

/** What is said as this round begins, as its place in `remarks`. Null: nothing, or whoever would say it has fallen. */
export function remarkIn(
  { remarks = [] }: Pick<ChapterDef, "remarks">,
  round: number,
  /** `called`: who the squads are. `helped`: whether anybody comes to help in this battle. */
  {
    battle,
    called,
    helped,
  }: {
    readonly battle: BattleState;
    readonly called: ReadonlyMap<SquadId, string>;
    readonly helped: boolean;
  },
): number | null {
  const index = remarks.findIndex((one) => one.round === round && (helped || !one.helped));
  const who = remarks[index]?.who;
  const fallen = battle.squads.some((squad) => called.get(squad.id) === who && !isStanding(squad));
  return who === undefined || fallen ? null : index;
}

/** A victory leads on, a defeat only to another go. Whoever fell gets up again, but not at once. */
export function afterChapter(
  rules: Rules,
  def: CampaignDef,
  state: CampaignState,
  chapter: ChapterDef,
  battle: BattleState,
  person?: string,
): CampaignState {
  const { called, game } = chapterBattle(rules, def, state, chapter, person);
  const band = chapter.band ? bandsFor(rules, def, state).find((one) => one.person === person) : undefined;
  if (battle.winner !== "attacker") {
    const again = { ...state, lost: state.lost + 1 };
    return band ? { ...again, realm: beaten(rules, def, state, band, battle) } : again;
  }
  const done = [...state.done, chapter.id];
  const members = new Set(companyOf(rules, def, { ...state, done }).map((one) => one.person.id));
  const hurt = chapter.band
    ? []
    : [...called].flatMap(([squad, who]) =>
        members.has(who) && !findSquad(battle, squad)?.health ? [who] : [],
      );
  const tally = state.tally + (tallyOf(def, state) === null ? 0 : routedOf(game, battle));
  const realm = band ? victorious(rules, def, state, chapter, band, battle) : state.realm;
  return withRealm(rules, def, { ...state, done, hurt, lost: 0, tally, realm });
}

/** Of those who were there from the beginning: whoever was called up during the battle was dead before. */
const routedOf = (game: GameState, battle: BattleState): number =>
  (game.battle?.squads ?? []).filter(({ id, side }) => side === "defender" && !findSquad(battle, id)?.health)
    .length;

/** On the way a defeat costs what it costs. Once the enemy is there it is only another go, as in every other act. */
function beaten(
  rules: Rules,
  def: CampaignDef,
  { realm, forms }: CampaignState,
  band: Band,
  battle: BattleState,
): RealmState | null {
  const act = realmActOf(def);
  if (!act || !realm || isDue(act.realm, realm)) return realm;
  return retreat(
    rules,
    act.realm,
    realm,
    survivorsOf(rules, band, formOf(def, { forms }, band.person), battle),
  );
}

/** The army stands where it has won, and whoever lives there joins it with an army of their own. */
function victorious(
  rules: Rules,
  def: CampaignDef,
  state: CampaignState,
  { id }: ChapterDef,
  band: Band,
  battle: BattleState,
): RealmState | null {
  const act = realmActOf(def);
  const { realm } = state;
  if (!act || !realm) return realm;
  const left = survivorsOf(rules, band, formOf(def, state, band.person), battle);
  const home = act.realm.settlements.find(({ visit }) => visit === id);
  if (!home) {
    const { columns, most } = act.realm;
    const after = changeBand(realm, band.person, left);
    // Once the last one is beaten there is time to get well, and for everybody who still wants to come
    const over = !columns.slice(0, -1).includes(id);
    const percent = over ? 100 : BREATHER;
    const bands = after.bands.map((one) =>
      restored(rules, over ? filled(rules, act.realm, one, most) : one, percent),
    );
    return { ...after, bands };
  }
  const hex = spotOf(home);
  const won = changeBand(realm, band.person, { ...left, ...(home.band ? {} : { hex }) });
  const joined = home.band ? [newBand(rules, leadersOf(def), home.band, hex)] : [];
  const settlements = [...won.settlements, ownOf(home)];
  return explore(act.realm, { ...won, settlements, bands: [...won.bands, ...joined] }, [hex]);
}

/** Which army attacks which place of the map. */
export type Raid = { readonly person: string; readonly hex: Hex };

/** A battle on the map that belongs to no chapter. */
export function raidBattle(rules: Rules, def: CampaignDef, state: CampaignState, { person, hex }: Raid) {
  const act = realmActOf(def);
  if (!act || !state.realm) throw new Error("There are no armies");
  return placeBattle(rules, act.realm, state.realm, person, hex, {
    campaign: def.faction,
    leader: formOf(def, state, person),
    difficulty: state.difficulty,
    seed: seedOf(state, `${hex.q},${hex.r} ${state.realm.round}`),
  });
}

export function afterRaid(
  rules: Rules,
  def: CampaignDef,
  state: CampaignState,
  { person, hex }: Raid,
  battle: BattleState,
): CampaignState {
  const act = realmActOf(def);
  if (!act || !state.realm) return state;
  const { game } = raidBattle(rules, def, state, { person, hex });
  const leader = formOf(def, state, person);
  const realm = afterPlace(rules, act.realm, state.realm, person, hex, leader, battle);
  if (battle.winner !== "attacker") return { ...state, realm, lost: state.lost + 1 };
  const tally = state.tally + (tallyOf(def, state) === null ? 0 : routedOf(game, battle));
  return { ...state, realm, lost: 0, tally };
}

/** How strong the army of the player is, in percent of its enemies: what they can do, and how well they are. */
export function oddsIn(rules: Rules, { battle }: GameState): number {
  const side = (of: Side) => battle?.squads.filter((squad) => squad.side === of) ?? [];
  const [own, foes] = [side("attacker"), side("defender")];
  const share = (squads: readonly Squad[]) => {
    const full = squads.reduce((sum, { unit }) => sum + unitDef(rules, unit).health, 0);
    return (100 * squads.reduce((sum, { health }) => sum + health, 0)) / Math.max(1, full);
  };
  const strength = strengthOf(rules, own, foes) * share(own);
  return Math.round((100 * strength) / Math.max(1, strengthOf(rules, foes, own) * share(foes)));
}

/** From the first round again, for whoever is not ready for the enemy. Null: there is nothing to begin again. */
export function anew(rules: Rules, def: CampaignDef, state: CampaignState): CampaignState | null {
  const act = realmActOf(def);
  if (!act || nowIn(def, state)?.act !== act.id) return null;
  return readCampaign(rules, def, { ...state, realm: null, lost: 0 });
}
