// Dams (GAME_DESIGN §6): as soon as one breaks, the water takes the others along, fills every dry bed on the board, puts out what burns
// there, and carries away whoever stands in it. Once in a battle, for both sides: it is about the right moment.
import type { BattleEvent } from "../commands.ts";
import { DIRECTIONS, type Hex, type HexKey, hexKey } from "../hex.ts";
import { obstacleDef, type Rules, terrainDef } from "../rules.ts";
import { carry } from "./current.ts";
import type { Changed } from "./rhythm.ts";
import { type BattleState, isStanding, type SquadId } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/** The dry hexes, and what they turn into. */
export const bedsOf = (rules: Rules, { board }: Pick<BattleState, "board">): Changed =>
  Object.values(board).flatMap(({ hex, terrain }) => {
    const to = terrainDef(rules, terrain).fills;
    return to === undefined ? [] : [{ hex, to }];
  });

/** Whether anything on the board still holds the water back. */
export const isHeld = (rules: Rules, { obstacles }: Pick<BattleState, "obstacles">): boolean =>
  Object.values(obstacles).some((id) => obstacleDef(rules, id).holds);

/** `spared`: whose turn ends anyway, and with it comes what the water does. */
export function release(rules: Rules, before: BattleState, spared: SquadId | null): Step {
  const changed = bedsOf(rules, before);
  const events: BattleEvent[] = [];
  const obstacles = { ...before.obstacles };
  for (const [key, obstacle] of Object.entries(before.obstacles) as [HexKey, string][]) {
    const hex = before.board[key]?.hex;
    if (!hex || !obstacleDef(rules, obstacle).holds) continue;
    delete obstacles[key];
    events.push({ type: "obstacleBroken", obstacle, hex });
  }
  if (changed.length === 0) return { battle: { ...before, obstacles }, events };
  const came = { type: "floodCame", changed } as const;
  events.push(came);
  let battle = afterFlood({ ...before, obstacles }, came);
  const beds = new Map(changed.map(({ hex, to }) => [hexKey(hex), terrainDef(rules, to).flows?.to]));
  // Whoever is furthest ahead goes first and makes room for those behind
  const ahead = (hex: Hex) => {
    const way = DIRECTIONS[beds.get(hexKey(hex)) ?? 0] as Hex;
    return 2 * (hex.q * way.q + hex.r * way.r) + hex.q * way.r + hex.r * way.q;
  };
  const there = before.squads
    .filter((squad) => isStanding(squad) && squad.id !== spared && beds.has(hexKey(squad.hex)))
    .sort((a, b) => ahead(b.hex) - ahead(a.hex));
  for (const { id } of there) {
    const carried = carry(rules, battle, id);
    if (!carried) continue;
    battle = carried.battle;
    events.push(...carried.events);
  }
  return { battle, events };
}

/** Also for the display, which knows only the event. */
export function afterFlood(battle: BattleState, { changed }: { readonly changed: Changed }): BattleState {
  const board = { ...battle.board };
  const fires = { ...battle.fires };
  for (const { hex, to } of changed) {
    const key = hexKey(hex);
    const field = board[key];
    if (field) board[key] = { ...field, terrain: to };
    delete fires[key];
  }
  return { ...battle, board, fires };
}
