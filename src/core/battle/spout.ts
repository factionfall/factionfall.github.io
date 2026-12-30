// Geysers (GAME_DESIGN §6): ground that is still for a while, boils for a round, and then throws whoever stands on it onto the hex that
// its arrow points to, up a cliff as well. Everybody can count along, so it is a trap for one and a lift for another.
import type { BattleEvent } from "../commands.ts";
import { CLIFF } from "../ground.ts";
import { DIRECTIONS, type Hex, hexKey } from "../hex.ts";
import { moveCostOf, type Rules, terrainDef, unitDef } from "../rules.ts";
import { withTerrain } from "./closing.ts";
import { canLand, landed, plunge } from "./shove.ts";
import { type BattleState, changeSquad, findSquad, heightAt, isStanding, type Squad } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Blown = Extract<BattleEvent, { type: "spoutsBlew" }>;

/** The hexes that throw somebody when this round ends. */
export const spoutingAt = (rules: Rules, { board }: Pick<BattleState, "board">): readonly Hex[] =>
  Object.values(board).flatMap(({ hex, terrain }) => (terrainDef(rules, terrain).spouts?.blows ? [hex] : []));

/** Where this one lands. Null: it stays. To defend does not help, as in a current: or nobody could end their turn there to be lifted. */
function goalOf(rules: Rules, battle: BattleState, squad: Squad): Hex | null {
  const { spouts } = terrainDef(rules, battle.board[hexKey(squad.hex)]?.terrain ?? "");
  if (!spouts?.blows || unitDef(rules, squad.unit).steady) return null;
  const way = DIRECTIONS[spouts.to] as Hex;
  const field = battle.board[hexKey({ q: squad.hex.q + way.q, r: squad.hex.r + way.r })];
  if (!field) return null;
  // It comes from above, so no cliff is too high
  const flat = { ...field, height: Math.min(field.height, heightAt(battle, squad.hex)) };
  return canLand(rules, battle, squad, squad.hex, flat) ? field.hex : null;
}

/** Everybody at once: whoever flies makes room for others, so all are asked again until nobody can go any more. */
function movesOf(rules: Rules, before: BattleState): Blown["moves"] {
  const moves: { id: string; from: Hex; to: Hex }[] = [];
  let battle = before;
  for (let more = true; more; ) {
    more = false;
    for (const squad of before.squads) {
      if (!isStanding(squad) || moves.some(({ id }) => id === squad.id)) continue;
      const to = goalOf(rules, battle, squad);
      if (!to) continue;
      moves.push({ id: squad.id, from: squad.hex, to });
      battle = changeSquad(battle, squad.id, { hex: to });
      more = true;
    }
  }
  return moves;
}

/** Also for the display, which knows only the event. */
export function afterSpouts(battle: BattleState, { changed, moves }: Omit<Blown, "type">): BattleState {
  const places = new Map(moves.map(({ id, to }) => [id, to]));
  return {
    ...battle,
    board: changed.reduce((now, { hex, to }) => withTerrain(now, [hex], to), battle.board),
    squads: battle.squads.map((one) => ({ ...one, hex: places.get(one.id) ?? one.hex })),
  };
}

/** A round has begun: what has boiled in the last one blows, and all of them go on to what they are next. */
export function blowSpouts(rules: Rules, before: BattleState): Step {
  const changed = Object.values(before.board).flatMap(({ hex, terrain }) => {
    const { spouts } = terrainDef(rules, terrain);
    return spouts ? [{ hex, to: spouts.next }] : [];
  });
  if (changed.length === 0) return { battle: before, events: [] };
  const moves = movesOf(rules, before);
  const blown: Blown = { type: "spoutsBlew", hexes: spoutingAt(rules, before), changed, moves };
  let battle = afterSpouts(before, blown);
  const events: BattleEvent[] = [blown];
  for (const { id, from, to } of moves) {
    const squad = findSquad(battle, id);
    // Somebody before may have thrown this one off a seesaw or set something off
    if (!squad || !isStanding(squad) || hexKey(squad.hex) !== hexKey(to)) continue;
    const drop = heightAt(before, from) - heightAt(before, to);
    const isLost = moveCostOf(rules, squad.unit, battle.board[hexKey(to)]?.terrain ?? "") === null;
    const after = isLost ? plunge(battle, squad, to) : landed(rules, battle, id, drop >= CLIFF ? drop : 0);
    battle = after.battle;
    events.push(...after.events);
  }
  return { battle, events };
}
