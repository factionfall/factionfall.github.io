// How strong the enemies of a campaign are (`CampaignDef.limits` in src/story/campaign.ts): only bosses may be a match for the player.
import { strengthOf } from "../../src/core/ladderBalance.ts";
import { unitDef } from "../../src/core/rules.ts";

/** In percent of `own`, with everybody as well as they begin. */
function percentOf(pack, foes, own) {
  const share = (squads) => {
    const full = squads.reduce((sum, { unit }) => sum + unitDef(pack, unit).health, 0);
    return squads.reduce((sum, { unit, health }) => sum + (health ?? unitDef(pack, unit).health), 0) / full;
  };
  const strength = strengthOf(pack, foes, own) * share(foes);
  return Math.round((100 * strength) / (strengthOf(pack, own, foes) * share(own)));
}

const plain = (units) => units.map((unit) => ({ unit }));

/** Every battle with the strongest enemies it can have: [name, percent of the weakest who could be sent there, boss]. */
export function strengths(campaign, pack) {
  const { acts, people, limits } = campaign;
  const realm = acts.find((act) => act.realm)?.realm;
  const armies = (realm?.bands ?? []).map(({ person, units }) => {
    const { unit, faction } = people.find(({ id }) => id === person);
    const more = Math.max(0, limits.squads - 1 - units.length);
    const begun = [unit, ...units];
    return { begun: plain(begun), full: plain([...begun, ...Array(more).fill(realm.people[faction])]) };
  });
  const most = (foes, owns) => Math.max(...owns.map((own) => percentOf(pack, foes, own)));
  const chapters = acts.flatMap(({ chapters }) =>
    chapters.map(({ id, band, boss = false, battle, instead = [], more = [] }) => {
      const { attacker, defender, turncoats } = battle;
      const owns = band ? armies.map(({ full }) => full) : [attacker.squads];
      const sides = [defender, ...instead.map((one) => one.defender)].map(({ squads }) =>
        [...squads, ...more].filter((_, index) => !turncoats?.squads.includes(index)),
      );
      return [`chapter.${id}`, Math.max(...sides.map((foes) => most(foes, owns))), boss];
    }),
  );
  const guarded = [
    ...(realm?.places ?? []).flatMap(({ id, guards }) => (guards ? [[`place.${id}`, guards]] : [])),
    ...(realm?.raids ?? []).map(({ round, place, guards }) => [`raid on ${place} in round ${round}`, guards]),
  ].map(([name, { units, boss = false }]) => {
    const owns = armies.map(({ begun }) => begun);
    return [name, most(plain(units), owns), boss];
  });
  return [...chapters, ...guarded];
}

export function checkStrength(campaign, pack) {
  const { limits } = campaign;
  if (!limits) return [];
  return strengths(campaign, pack).flatMap(([name, percent, boss]) => {
    const limit = boss ? limits.boss : limits.usual;
    return percent > limit ? [`${name}: enemies of ${percent} %, ${limit} % at most`] : [];
  });
}
