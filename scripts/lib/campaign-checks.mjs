// Checks of a story told in battles (src/story/campaign.ts): whether everybody and everything it names is there.

import { companyOf, nowIn, startCampaign } from "../../src/core/campaign.ts";
import { chapterBattle } from "../../src/core/campaignBattle.ts";
import { DIFFICULTIES } from "../../src/core/state.ts";
import { checkRealm } from "./realm-checks.mjs";
import { checkStrength } from "./strength-checks.mjs";

const campaignsOf = ({ campaigns = [] }) => campaigns;
const chaptersOf = ({ acts }) => acts.flatMap(({ chapters }) => chapters);
const talksOf = ({ before, after, fire }) =>
  Object.entries({ before, after, fire }).filter(([, talk]) => talk);
/** Every conversation with the start of its keys, in the order in which they can come. */
const allTalksOf = ({ acts }) =>
  acts.flatMap(({ id, before, chapters, turn }) => [
    ...(before ? [[`${id}.before`, before]] : []),
    ...chapters.flatMap((chapter) => talksOf(chapter).map(([when, talk]) => [`${chapter.id}.${when}`, talk])),
    ...(turn ? [[`${id}.turn`, turn.talk]] : []),
  ]);

/** What the last conversation can end with. */
const endingsOf = (campaign) => {
  const last = campaign.acts.at(-1).chapters.at(-1).after?.choice;
  return campaign.epilogue !== undefined && last?.id === campaign.epilogue ? last.options : [];
};

/** Ids by kind, as in contentIds() of story-checks.mjs. */
export function campaignIds(pack) {
  const all = campaignsOf(pack);
  const chapters = all.flatMap(chaptersOf);
  return {
    campaign: all.map(({ id }) => id),
    act: all.flatMap(({ acts }) => acts.map(({ id }) => id)),
    chapter: chapters.map(({ id }) => id),
    person: all.flatMap(({ people }) => people.map(({ id }) => id)),
    ...realmIds(all),
    choice: all.flatMap(allTalksOf).flatMap(([, { choice }]) => choice?.id ?? []),
  };
}

const realmsOf = ({ acts }) => acts.flatMap(({ realm }) => realm ?? []);

const realmIds = (all) => {
  const maps = all.flatMap(realmsOf);
  const ids = (list) => maps.flatMap((map) => map[list].map(({ id }) => id));
  return { settlement: ids("settlements"), place: ids("places"), structure: ids("structures") };
};

/** Every text besides "<kind>.<id>". */
export function campaignKeys(pack) {
  return campaignsOf(pack).flatMap((campaign) => {
    const chapters = chaptersOf(campaign);
    const members = new Set([...campaign.company, ...chapters.flatMap(({ joins = [] }) => joins)]);
    return [
      `campaign.${campaign.id}.intro`,
      ...[...members].map((id) => `person.${id}.about`),
      ...chapters.flatMap((chapter) => [
        `chapter.${chapter.id}.aim`,
        ...(chapter.remarks ?? []).map((_, index) => `remark.${chapter.id}.${index + 1}`),
      ]),
      ...allTalksOf(campaign).flatMap(([talk, { lines, choice }]) => [
        ...lines.map((_, index) => `line.${talk}.${index + 1}`),
        ...(choice?.options ?? []).map((option) => `choice.${choice.id}.${option}`),
        ...Object.keys(choice?.needs ?? {}).map((option) => `choice.${choice.id}.${option}.closed`),
      ]),
      ...endingsOf(campaign).flatMap((ending) => [
        ...[`epilogue.${ending}`, `epilogue.${ending}.told`],
        ...[...members].map((id) => `epilogue.${ending}.${id}`),
      ]),
      ...realmsOf(campaign).flatMap(({ people, structures, settlements }) => [
        ...Object.keys(people).map((faction) => `settlement.new.${faction}`),
        ...structures.map(({ id }) => `structure.${id}.about`),
        ...settlements.filter(({ errand }) => errand).map(({ id }) => `settlement.${id}.errand`),
      ]),
      ...campaign.acts.filter(({ realm }) => realm).flatMap(({ id }) => [`act.${id}.goal`, `act.${id}.last`]),
      ...campaign.acts.filter(({ turn }) => turn?.tallies).map(({ id }) => `act.${id}.tally`),
    ];
  });
}

/** `checkBattle`: what holds for every battle of a story. */
export function checkCampaigns(pack, checkBattle) {
  return campaignsOf(pack).flatMap((campaign) => checkCampaign(campaign, pack, checkBattle));
}

function checkCampaign(campaign, pack, checkBattle) {
  const at = `campaign.${campaign.id}`;
  const problems = [];
  const people = new Set(campaign.people.map(({ id }) => id));
  const known = (where, ids = []) => {
    for (const id of ids) if (!people.has(id)) problems.push(`${where}: nobody is called "${id}"`);
  };
  const factions = new Set(pack.factions.map(({ id }) => id));
  for (const { id, faction, unit } of campaign.people) {
    if (!factions.has(faction)) problems.push(`${at}: ${id} is of the unknown faction "${faction}"`);
    if (!pack.units.some((one) => one.id === unit)) problems.push(`${at}: ${id} is an unknown "${unit}"`);
  }
  if (!factions.has(campaign.faction)) problems.push(`${at}: unknown faction "${campaign.faction}"`);
  known(at, campaign.company);
  if (campaign.epilogue !== undefined && endingsOf(campaign).length === 0)
    problems.push(`${at}: the last conversation does not decide the epilogue`);
  const choices = new Map();
  const lefts = new Set(
    campaign.acts.flatMap(({ visits, chapters }) => (visits ? chapters.map(({ id }) => id) : [])),
  );
  const possible = (when) =>
    "choice" in when ? choices.get(when.choice)?.includes(when.is) : lefts.has(when.left);
  for (const act of campaign.acts) {
    const { id, visits, chapters, turn } = act;
    if (act.realm) problems.push(...checkRealm(campaign, act, pack, checkBattle));
    const most = visits ?? chapters.length;
    if (!(most > 0 && most <= chapters.length)) problems.push(`act.${id}: ${visits} visits`);
    if (turn && !(turn.after > 0 && turn.after <= most))
      problems.push(`act.${id}: turns after ${turn.after}`);
  }
  for (const [talk, { lines, choice }] of allTalksOf(campaign)) {
    known(
      `line.${talk}`,
      lines.flatMap(({ who }) => who ?? []),
    );
    for (const { when } of lines)
      if (when && !possible(when)) problems.push(`line.${talk}: ${JSON.stringify(when)} can never be`);
    if (!choice) continue;
    if (choice.options.length < 2) problems.push(`line.${talk}: nothing to choose`);
    const needs = Object.entries(choice.needs ?? {});
    if (needs.length >= choice.options.length) problems.push(`choice.${choice.id}: everything can be closed`);
    for (const [option, { least, of }] of needs)
      if (!choice.options.includes(option) || !of.every(possible) || !(least > 0 && least <= of.length))
        problems.push(`choice.${choice.id}: "${option}" can never be open`);
    choices.set(choice.id, choice.options);
  }
  for (const chapter of chaptersOf(campaign)) {
    const { id, battle, joins, rises, needs, remarks = [] } = chapter;
    const where = `chapter.${id}`;
    if (battle.attacker.faction !== campaign.faction) problems.push(`${where}: the company does not attack`);
    if (chapter.band && !campaign.acts.some(({ realm }) => realm))
      problems.push(`${where}: there are no armies`);
    if (battle.defender.faction === campaign.faction) problems.push(`${where}: the company against itself`);
    const squads = [...battle.attacker.squads, ...battle.defender.squads];
    known(where, [...squads.flatMap(({ who }) => who ?? []), ...(joins ?? []), ...(rises ?? [])]);
    known(where, [...(needs ?? []), ...remarks.map(({ who }) => who)]);
    if (remarks.some(({ round }) => !(Number.isSafeInteger(round) && round > 1)))
      problems.push(`${where}: something is said before the second round`);
    if (remarks.some(({ helped }) => helped) && !chapter.allies)
      problems.push(`${where}: something is said about help that never comes`);
    // Whoever is escorted has to be the last of them, however many are hurt
    const last = battle.attacker.squads.at(-1);
    if (battle.task?.kind === "escort" && battle.task.side === "attacker" && last.who)
      if (!needs?.includes(last.who))
        problems.push(`${where}: without ${last.who} there is nobody to escort`);
    const { tallied } = chapter;
    if (
      tallied &&
      !(tallied.least > 0 && tallied.every > 0 && tallied.least <= battle.defender.squads.length)
    )
      problems.push(`${where}: at least ${tallied.least} of ${battle.defender.squads.length}`);
    for (const { who } of chapter.allies?.squads ?? []) known(`${where}.allies`, who ? [who] : []);
    for (const { when } of [...(chapter.instead ?? []), ...(chapter.allies?.squads ?? [])])
      if (when && !possible(when)) problems.push(`${where}: ${JSON.stringify(when)} can never be`);
    if (chapter.allies && !(Number.isSafeInteger(chapter.allies.round) && chapter.allies.round > 1))
      problems.push(`${where}: allies in round ${chapter.allies.round}`);
    for (const { unit } of chapter.allies?.squads ?? [])
      if (!pack.units.some((one) => one.id === unit)) problems.push(`${where}: unknown ally "${unit}"`);
    problems.push(...checkBattle({ ...battle, id }, pack));
  }
  for (const [index, { id, goal }] of (campaign.badges ?? []).entries()) {
    if (campaign.badges.findIndex((other) => other.id === id) !== index) problems.push(`badge ${id} twice`);
    const { settlements = [] } = realmsOf(campaign)[0] ?? {};
    const can = {
      act: campaign.acts.some((act) => act.id === goal.act),
      ending: endingsOf(campaign).includes(goal.option),
      level: DIFFICULTIES.includes(goal.least) && endingsOf(campaign).length > 0,
      settlements: goal.count > 0 && goal.count <= settlements.length,
    };
    if (!can[goal.of]) problems.push(`nobody can get badge ${id}`);
  }
  return problems.length > 0 ? problems : [...checkStrength(campaign, pack), ...playThrough(campaign, pack)];
}

/** Every chapter can be begun, whatever came before it, and somebody of the company is in it. */
function playThrough(campaign, pack) {
  const problems = new Set();
  // As many ways as an act has chapters: each of them comes first once, and each is left out
  for (let way = 0; way < Math.max(...campaign.acts.map(({ chapters }) => chapters.length)); way++) {
    let state = startCampaign(campaign, { difficulty: DIFFICULTIES[0], seed: 1 });
    for (let now = nowIn(campaign, state); now; now = nowIn(campaign, state)) {
      const members = new Set(companyOf(pack, campaign, state).map(({ person }) => person.id));
      for (const chapter of now.open) {
        try {
          const { game, called } = chapterBattle(pack, campaign, state, chapter);
          if (!game.battle.squads.some(({ id, side }) => side === "attacker" && members.has(called.get(id))))
            problems.add(`chapter.${chapter.id}: nobody of the company fights`);
        } catch (error) {
          problems.add(`chapter.${chapter.id}, ${state.done.length} won before: ${error.message}`);
        }
      }
      state = { ...state, done: [...state.done, now.open[way % now.open.length].id], tally: way * 9 };
    }
  }
  return [...problems];
}
