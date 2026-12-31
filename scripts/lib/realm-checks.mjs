// Checks of an act in which armies are raised (src/story/realm.ts): whether everything it names is there, and whether it can be reached.
import { distance, fromOffset, hexKey, neighbours } from "../../src/core/hex.ts";
import { lineUp } from "../../src/core/realm/fight.ts";
import { isHome, landOf, spotOf } from "../../src/core/realm/state.ts";

export function checkRealm(campaign, { id, chapters, realm }, pack, checkBattle) {
  const at = `act.${id}.realm`;
  const problems = [];
  const resources = new Set(pack.resources.map((one) => one.id));
  const units = new Map(pack.units.map((one) => [one.id, one]));
  const factions = new Set(pack.factions.map((one) => one.id));
  const visits = new Set(chapters.map((one) => one.id));
  const people = new Map(campaign.people.map((one) => [one.id, one]));
  const paid = (where, amounts = {}) => {
    for (const [resource, amount] of Object.entries(amounts))
      if (!resources.has(resource) || !(resource in realm.purse) || !(amount >= 0))
        problems.push(`${where}: ${amount} of "${resource}"`);
  };
  const ofPeople = (where, faction, list) => {
    for (const unit of list)
      if (!units.has(unit)) problems.push(`${where}: unknown unit "${unit}"`);
      else if (!unit.startsWith(`${faction}.`)) problems.push(`${where}: "${unit}" is not of ${faction}`);
  };

  let land;
  try {
    land = landOf(realm);
  } catch (error) {
    return [`${at}: ${error.message}`];
  }
  const terrain = new Map(pack.terrain.map((one) => [one.id, one]));
  for (const kind of Object.values(realm.map.legend))
    if (!terrain.has(kind)) return [`${at}: unknown terrain "${kind}"`];

  paid(at, realm.purse);
  paid(`${at}.founding`, realm.founding.cost);
  for (const column of realm.columns)
    if (!visits.has(column)) problems.push(`${at}: unknown chapter "${column}"`);
  for (const chapter of chapters) {
    if (!chapter.band) problems.push(`chapter.${chapter.id}: no army fights`);
    const waits = realm.settlements.filter(({ visit }) => visit === chapter.id).length;
    if (waits !== (realm.columns.includes(chapter.id) ? 0 : 1))
      problems.push(`chapter.${chapter.id}: waits in ${waits} settlements`);
  }

  // Every place on ground of its own that somebody can walk to
  const [first] = realm.settlements.filter(isHome);
  if (!first) return [...problems, `${at}: nowhere to begin`];
  const reached = new Set([hexKey(spotOf(first))]);
  const queue = [spotOf(first)];
  for (const hex of queue)
    for (const next of neighbours(hex)) {
      const field = land.get(hexKey(next));
      if (!field || reached.has(hexKey(next)) || terrain.get(field.terrain).moveCost === null) continue;
      reached.add(hexKey(next));
      queue.push(next);
    }
  const { like, ways } = realm.roads ?? { ways: [] };
  if (realm.roads && !terrain.has(like)) problems.push(`${at}.roads: unknown terrain "${like}"`);
  for (const way of ways)
    way.forEach(([column, row], index) => {
      const hex = fromOffset(column, row);
      if (!reached.has(hexKey(hex))) problems.push(`${at}.roads: nobody can walk on ${column},${row}`);
      if (index > 0 && distance(fromOffset(...way[index - 1]), hex) !== 1)
        problems.push(`${at}.roads: a gap before ${column},${row}`);
    });
  const spots = new Set();
  for (const { id: place, column, row } of [...realm.settlements, ...realm.places]) {
    const key = hexKey(fromOffset(column, row));
    if (!reached.has(key)) problems.push(`${at}: nobody gets to "${place}"`);
    if (spots.has(key)) problems.push(`${at}: "${place}" stands on something else`);
    spots.add(key);
  }

  const structures = new Set(realm.structures.map((one) => one.id));
  const bands = [...realm.bands, ...realm.settlements.flatMap(({ band }) => band ?? [])];
  if (new Set(bands.map(({ person }) => person)).size < bands.length)
    problems.push(`${at}: somebody leads two armies`);
  for (const { person, units: list } of bands) {
    const leader = people.get(person);
    if (!leader || !realm.people[leader.faction]) problems.push(`${at}: "${person}" cannot lead an army`);
    else ofPeople(`${at}.${person}`, leader.faction, [leader.unit, ...list]);
    if (list.length >= realm.most) problems.push(`${at}.${person}: too many`);
  }
  for (const { id: home, faction, built, slots, visit, errand } of realm.settlements) {
    const place = realm.places.find((one) => one.id === errand);
    if (errand !== undefined && (visit !== undefined || !place?.guards))
      problems.push(`settlement.${home}: nobody to be rid of in "${errand}"`);
    if (!realm.people[faction]) problems.push(`settlement.${home}: unknown people "${faction}"`);
    if (built.length > slots || !built.every((one) => structures.has(one)))
      problems.push(`settlement.${home}: cannot have ${built.join(", ")}`);
  }
  for (const [faction, unit] of Object.entries(realm.people)) ofPeople(at, faction, [unit]);
  for (const { id: structure, cost, price, income, hires, trains = [], rounds } of realm.structures) {
    const where = `structure.${structure}`;
    for (const amounts of [cost, price, income, ...trains]) paid(where, amounts);
    if (!(rounds > 0)) problems.push(`${where}: ${rounds} rounds`);
    if (!hires) continue;
    for (const faction of Object.keys(realm.people)) {
      if (!hires[faction]?.length) problems.push(`${where}: nobody for ${faction}`);
      ofPeople(where, faction, hires[faction] ?? []);
    }
  }

  const guarded = [
    ...realm.places.flatMap(({ id: place, guards }) => (guards ? [[place, guards]] : [])),
    ...realm.raids.map(({ place, guards }) => [place, guards]),
  ];
  for (const [place, { faction, map, units: list }] of guarded) {
    const where = `place.${place}`;
    if (!realm.places.some((one) => one.id === place)) problems.push(`${at}: unknown place "${place}"`);
    if (!factions.has(faction)) problems.push(`${where}: unknown faction "${faction}"`);
    if (!list.every((unit) => units.has(unit))) problems.push(`${where}: unknown guards`);
    else
      try {
        const full = Array.from({ length: realm.most }, () => ({ unit: list[0] }));
        const attacker = { faction: campaign.faction, squads: lineUp(pack, map, "attacker", full) };
        const squads = list.map((unit) => ({ unit }));
        const defender = { faction, squads: lineUp(pack, map, "defender", squads) };
        problems.push(...checkBattle({ id: place, map, attacker, defender }, pack));
      } catch (error) {
        problems.push(`${where}: ${error.message}`);
      }
  }
  for (const { id: place, income, gain } of realm.places) {
    paid(`place.${place}`, income);
    paid(`place.${place}`, gain);
  }
  for (const { round, place } of realm.raids)
    if (!(round > 1 && round <= realm.rounds)) problems.push(`${at}: raid on "${place}" in round ${round}`);
  return problems;
}
