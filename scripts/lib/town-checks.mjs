// Checks of what settlements look like from the inside (src/story/town.ts): everything that can stand in one needs a picture and words.
const COLOUR = /^#[0-9a-f]{6}$/i;

const realmsOf = ({ campaigns = [] }) =>
  campaigns.flatMap(({ acts }) => acts.flatMap(({ realm }) => realm ?? []));
const townOf = (pack) => pack.look?.models?.town;

/** The texts for it. */
export function townKeys(pack) {
  const town = townOf(pack);
  if (!town) return [];
  const numbers = (key, count) => Array.from({ length: count }, (_, index) => `${key}.${index + 1}`);
  const structures = new Set(realmsOf(pack).flatMap((realm) => realm.structures.map(({ id }) => id)));
  return [
    ...[...structures].flatMap((id) => numbers(`structure.${id}.said`, town.says)),
    "pet",
    ...numbers("pet", town.pet.says),
  ];
}

/** `things`: names of the kit. */
export function checkTown(pack, things) {
  const town = townOf(pack);
  if (!town) return [];
  const problems = [];
  const at = "models.town";
  const same = (what, has, needs) => {
    for (const id of new Set(needs))
      if (!has.includes(id)) problems.push(`${at}.${what}: "${id}" is missing`);
    for (const id of has) if (!needs.includes(id)) problems.push(`${at}.${what}: "${id}" is unknown`);
  };
  const realms = realmsOf(pack);
  same(
    "buildings",
    Object.keys(town.buildings),
    realms.flatMap((realm) => realm.structures.map(({ id }) => id)),
  );
  same(
    "peoples",
    Object.keys(town.peoples),
    realms.flatMap((realm) => Object.keys(realm.people)),
  );
  const inside = (spot) => spot.every((percent) => percent >= 0 && percent <= 100);
  for (const [id, building] of Object.entries(town.buildings))
    for (const spot of [building.at, building.top, building.smoke ?? [0, 0]])
      if (!inside(spot)) problems.push(`${at}.buildings.${id}: ${spot} is outside`);
  const all = {
    ...town.buildings,
    ...Object.fromEntries(
      Object.entries(town.peoples).map(([id, { monument }]) => [`monument of ${id}`, monument]),
    ),
    ...{ scaffold: town.scaffold, pet: town.pet.thing },
  };
  for (const [id, { thing, extra = [] }] of Object.entries(all)) {
    if (thing === undefined ? extra.length === 0 : !things.has(thing))
      problems.push(`${at}: nothing to see of ${id}`);
    for (const { paint } of extra)
      if (paint !== "faction" && !COLOUR.test(paint)) problems.push(`${at}: ${id} has the colour "${paint}"`);
  }
  for (const [id, { paint }] of Object.entries(town.peoples))
    for (const colour of paint.flat())
      if (colour !== "faction" && !COLOUR.test(colour))
        problems.push(`${at}.peoples.${id}: "${colour}" is not a colour`);
  if (!pack.look.sounds?.units?.[town.pet.voice])
    problems.push(`${at}.pet: nobody sounds like "${town.pet.voice}"`);
  if (!pack.terrain.some(({ id }) => id === town.roads.like))
    problems.push(`${at}.roads: unknown terrain "${town.roads.like}"`);
  // The camp of a ladder borrows its houses from the settlements
  for (const id of town.camp ? [town.camp.recruit, town.camp.gear] : [])
    if (!town.buildings[id]) problems.push(`${at}.camp: unknown building "${id}"`);
  if (town.camp && !pack.terrain.some(({ id }) => id === town.camp.terrain))
    problems.push(`${at}.camp: unknown terrain "${town.camp.terrain}"`);
  return problems;
}
