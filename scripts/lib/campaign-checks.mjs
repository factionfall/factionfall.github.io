// Checks of a story told in battles (src/story/campaign.ts): whether everybody and everything it names is there.

import { chapterBattle, companyOf, nowIn, startCampaign } from "../../src/core/campaign.ts";
import { DIFFICULTIES } from "../../src/core/state.ts";

const campaignsOf = ({ campaigns = [] }) => campaigns;
const chaptersOf = ({ acts }) => acts.flatMap(({ chapters }) => chapters);
const talksOf = ({ before, after, fire }) =>
  Object.entries({ before, after, fire }).filter(([, talk]) => talk);

/** Ids by kind, as in contentIds() of story-checks.mjs. */
export function campaignIds(pack) {
  const all = campaignsOf(pack);
  const chapters = all.flatMap(chaptersOf);
  return {
    campaign: all.map(({ id }) => id),
    act: all.flatMap(({ acts }) => acts.map(({ id }) => id)),
    chapter: chapters.map(({ id }) => id),
    person: all.flatMap(({ people }) => people.map(({ id }) => id)),
    choice: chapters.flatMap((chapter) => talksOf(chapter).flatMap(([, { choice }]) => choice?.id ?? [])),
  };
}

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
        ...talksOf(chapter).flatMap(([when, { lines, choice }]) => [
          ...lines.map((_, index) => `line.${chapter.id}.${when}.${index + 1}`),
          ...(choice?.options ?? []).map((option) => `choice.${choice.id}.${option}`),
        ]),
      ]),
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
  const choices = new Map();
  for (const chapter of chaptersOf(campaign)) {
    const { id, battle, joins, rises, needs, remarks = [] } = chapter;
    const where = `chapter.${id}`;
    if (battle.attacker.faction !== campaign.faction) problems.push(`${where}: the company does not attack`);
    if (battle.defender.faction === campaign.faction) problems.push(`${where}: the company against itself`);
    const squads = [...battle.attacker.squads, ...battle.defender.squads];
    known(where, [...squads.flatMap(({ who }) => who ?? []), ...(joins ?? []), ...(rises ?? [])]);
    known(where, [...(needs ?? []), ...remarks.map(({ who }) => who)]);
    if (remarks.some(({ round }) => !(Number.isSafeInteger(round) && round > 1)))
      problems.push(`${where}: something is said before the second round`);
    // Whoever is escorted has to be the last of them, however many are hurt
    const last = battle.attacker.squads.at(-1);
    if (battle.task?.kind === "escort" && battle.task.side === "attacker" && last.who)
      if (!needs?.includes(last.who))
        problems.push(`${where}: without ${last.who} there is nobody to escort`);
    for (const [when, { lines, choice }] of talksOf(chapter)) {
      known(
        `${where}.${when}`,
        lines.flatMap(({ who }) => who ?? []),
      );
      for (const line of lines)
        if (line.when && !choices.get(line.when.choice)?.includes(line.when.is))
          problems.push(`${where}.${when}: nobody has chosen "${line.when.is}" by then`);
      if (choice && choice.options.length < 2) problems.push(`${where}.${when}: nothing to choose`);
      if (choice) choices.set(choice.id, choice.options);
    }
    problems.push(...checkBattle({ ...battle, id }, pack));
  }
  return problems.length > 0 ? problems : playThrough(campaign, pack);
}

/** Every chapter can be begun, and somebody of the company is in it. */
function playThrough(campaign, pack) {
  const problems = [];
  let state = startCampaign(campaign, { difficulty: DIFFICULTIES[0], seed: 1 });
  for (let now = nowIn(campaign, state); now; now = nowIn(campaign, state)) {
    const members = new Set(companyOf(pack, campaign, state).map(({ person }) => person.id));
    for (const chapter of now.open) {
      const { game, called } = chapterBattle(pack, campaign, state, chapter);
      const mine = game.battle.squads.filter(
        ({ id, side }) => side === "attacker" && members.has(called.get(id)),
      );
      if (mine.length === 0) problems.push(`chapter.${chapter.id}: nobody of the company fights`);
    }
    state = { ...state, done: [...state.done, now.open[0].id] };
  }
  return problems;
}
