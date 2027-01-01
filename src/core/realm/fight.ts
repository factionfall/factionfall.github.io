// An army on a battlefield, and what is left of it afterwards.
import type { GuardsDef, RealmDef } from "../../story/realm.ts";
import type { BattleSideDef } from "../../story/types.ts";
import { battleGame } from "../battle/fromStory.ts";
import { type BattleState, findSquad, type SquadId } from "../battle/state.ts";
import { distance, type Hex, hexKey, sameHex, toOffset } from "../hex.ts";
import { type FieldMap, readMap, readObstacles } from "../map.ts";
import { type Rules, terrainDef, unitDef } from "../rules.ts";
import type { Difficulty, GameState } from "../state.ts";
import { enter } from "./march.ts";
import { rankOf } from "./settle.ts";
import {
  type Band,
  bandOf,
  changeBand,
  explore,
  fresh,
  guardsOf,
  hostOn,
  isGuarded,
  landOf,
  placeOn,
  type RealmState,
  settlementOn,
  spotOf,
} from "./state.ts";

/** Whoever has fallen gets up again, with so many percent of their health. The leader always, the others after a victory. */
const RISEN = 34;

type Spot = { readonly column: number; readonly row: number };
type Fighter = {
  readonly unit: string;
  readonly health?: number;
  readonly who?: string;
};

/** The leader first. `leader`: what they are by now. */
export function fightersOf(rules: Rules, { person, health, squads }: Band, leader: string): Fighter[] {
  const most = unitDef(rules, leader).health;
  return [{ unit: leader, who: person, health: Math.max(1, Math.round((most * health) / 100)) }, ...squads];
}

/** An army that is too small to go on is joined by the simplest fighters of its people. */
export function filled(rules: Rules, { people }: RealmDef, band: Band, least: number): Band {
  const unit = people[band.faction];
  const missing = Math.max(0, least - 1 - band.squads.length);
  if (unit === undefined || missing === 0) return band;
  return { ...band, squads: [...band.squads, ...Array.from({ length: missing }, () => fresh(rules, unit))] };
}

/** Everybody gets a place: `given` ones first, then those next to them. Whoever fights at close range stands in front. */
export function lineUp(
  rules: Rules,
  mapId: string,
  side: "attacker" | "defender",
  fighters: readonly Fighter[],
  given: readonly Spot[] = [],
  taken: readonly Spot[] = [],
): BattleSideDef["squads"] {
  const map = rules.maps.find(({ id }) => id === mapId);
  if (!map) throw new Error(`Unknown map "${mapId}"`);
  const board = readMap(map);
  const obstacles = readObstacles(map);
  const wide = map.rows[0]?.split(" ").length ?? 0;
  const forward = side === "attacker" ? 1 : -1;
  const middle = {
    column: side === "attacker" ? 1 : wide - 2,
    row: Math.floor(map.rows.length / 2),
  };
  const first = given.slice(0, fighters.length);
  const away = [...first, ...taken].map((spot) => hexKey(spotOf(spot)));
  const around = first.length > 0 ? first.map(spotOf) : [spotOf(middle)];
  const near = (hex: Hex) => Math.min(...around.map((one) => distance(one, hex)));
  const ground = groundOf(board);
  const free = [...board.values()]
    .filter(({ hex, terrain }) => {
      const key = hexKey(hex);
      return terrain === ground && obstacles[key] === undefined && !away.includes(key);
    })
    .sort((a, b) => near(a.hex) - near(b.hex) || forward * (a.hex.q - b.hex.q) || a.hex.r - b.hex.r)
    .map(({ hex }) => toOffset(hex));
  const spots = [...first, ...free]
    .slice(0, fighters.length)
    .sort((a, b) => forward * (b.column - a.column) || a.row - b.row);
  if (spots.length < fighters.length) throw new Error(`No room for ${fighters.length} on "${mapId}"`);
  const toughness = ({ unit }: Fighter) => {
    const { health, armour, range } = unitDef(rules, unit);
    return health + 4 * armour - 100 * range;
  };
  const order = [...fighters].sort((a, b) => toughness(b) - toughness(a));
  return fighters.map((fighter) => {
    // Only the place: in the pack somebody else stands there
    const { column, row } = spots[order.indexOf(fighter)] ?? middle;
    return { ...fighter, column, row };
  });
}

/** What most of the map consists of: nobody begins in a hole or on spikes. */
function groundOf(board: FieldMap): string {
  const counts = new Map<string, number>();
  for (const { terrain } of board.values()) counts.set(terrain, (counts.get(terrain) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

export type PlaceBattle = {
  readonly campaign: string;
  readonly leader: string;
  readonly difficulty: Difficulty;
  readonly seed: number;
};

/** Against those who guard a place. `campaign`: colours for an army that meets its own people. */
export function placeBattle(
  rules: Rules,
  def: RealmDef,
  state: RealmState,
  person: string,
  hex: Hex,
  { campaign, leader, difficulty, seed }: PlaceBattle,
): { readonly game: GameState; readonly called: ReadonlyMap<SquadId, string>; readonly guards: GuardsDef } {
  const band = bandOf(state, person);
  const place = placeOn(def, hex);
  const guards = place && guardsOf(def, state, place);
  if (!band || !place || !guards) throw new Error(`Nobody to fight on ${hexKey(hex)}`);
  const { map } = guards;
  const attacker = {
    faction: band.faction === guards.faction ? campaign : band.faction,
    squads: lineUp(rules, map, "attacker", fightersOf(rules, band, leader)),
  };
  const squads = guards.units.map((unit) => ({ unit }));
  const defender = { faction: guards.faction, squads: lineUp(rules, map, "defender", squads) };
  const game = battleGame(
    rules,
    { id: place.id, map, attacker, defender },
    { controllers: { [attacker.faction]: "human", [defender.faction]: "ai" }, difficulty, seed },
  );
  return { game, called: new Map([["a1", person]]), guards };
}

/** The army after a battle: worn out, so it stays where it is for this round. After a victory
 * everybody has one more to their name. After a defeat only every second of the fallen comes back, and everybody who has ever risen. */
export function survivorsOf(rules: Rules, band: Band, leader: string, battle: BattleState): Band {
  const healthOf = (index: number) => findSquad(battle, `a${index + 1}`)?.health ?? 0;
  const percent = Math.round((healthOf(0) * 100) / unitDef(rules, leader).health);
  let fallen = 0;
  return {
    ...band,
    health: Math.min(100, Math.max(RISEN, percent)),
    squads: band.squads.flatMap(({ unit, wins = 0 }, index) => {
      const won = battle.winner === "attacker" ? { wins: wins + 1 } : wins > 0 ? { wins } : {};
      const health = healthOf(index + 1);
      const full = unitDef(rules, unit).health;
      if (health > 0) return [{ unit, health: Math.min(health, full), ...won }];
      const risen = rankOf(rules, unit) > 1;
      if (!risen) fallen++;
      const back = battle.winner === "attacker" || risen || fallen % 2 === 0;
      return back ? [{ unit, health: Math.ceil((full * RISEN) / 100), ...won }] : [];
    }),
    ...{ moves: 0, half: false },
  };
}

/** The winner stands where the guards stood, the loser at home. */
export function afterPlace(
  rules: Rules,
  def: RealmDef,
  state: RealmState,
  person: string,
  hex: Hex,
  leader: string,
  battle: BattleState,
): RealmState {
  const band = bandOf(state, person);
  const place = placeOn(def, hex);
  if (!band || !place) return state;
  const left = survivorsOf(rules, band, leader, battle);
  if (battle.winner !== "attacker") return retreat(rules, def, state, left);
  const owners = { ...state.owners, ...(state.held.includes(place.id) && { [place.id]: band.faction }) };
  const beaten = { ...state, owners, raided: state.raided.filter((id) => id !== place.id) };
  // As if nobody had ever been there: whatever is to be had goes to whoever walks in
  const free = { ...def, places: def.places.map((one) => (one === place ? withoutGuards(one) : one)) };
  const moved = explore(def, changeBand(beaten, person, { ...left, hex }), [hex]);
  return enter(free, moved, hex, band.faction).state;
}

const withoutGuards = <T extends { readonly guards?: GuardsDef }>({ guards: _, ...rest }: T) => rest;

/** To the nearest own settlement, or next to it if somebody is there already. */
export function retreat(rules: Rules, def: RealmDef, state: RealmState, band: Band): RealmState {
  const homes = state.settlements.map(({ hex }) => hex);
  const [home] = [...homes].sort((a, b) => distance(a, band.hex) - distance(b, band.hex));
  if (!home) return changeBand(state, band.person, band);
  const isFree = (hex: Hex) =>
    !state.bands.some((other) => other.person !== band.person && sameHex(other.hex, hex)) &&
    !isGuarded(def, state, hex) &&
    (sameHex(hex, home) || !settlementOn(state, hex)) &&
    !hostOn(def, state, hex);
  const [to = band.hex] = [...landOf(def).values()]
    .filter(({ hex, terrain }) => terrainDef(rules, terrain).moveCost !== null && isFree(hex))
    .map(({ hex }) => hex)
    .sort((a, b) => distance(a, home) - distance(b, home));
  return changeBand(explore(def, state, [to]), band.person, { ...band, hex: to });
}
