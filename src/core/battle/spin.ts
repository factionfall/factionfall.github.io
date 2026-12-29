// Turntables (GAME_DESIGN §6): whoever stands beside one can turn it instead of attacking. Everybody around it moves on by one hex,
// clockwise and all at once, so a full ring turns as well. Whoever defends holds their ground, and is in the way of those behind.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { CLIFF } from "../ground.ts";
import { type Hex, hexKey, neighbours, sameHex } from "../hex.ts";
import { moveCostOf, type Rules, terrainDef } from "../rules.ts";
import { arrive } from "./gate.ts";
import { landed, plunge } from "./shove.ts";
import { type BattleState, findSquad, heightAt, isBarred, isStanding, type Squad } from "./state.ts";
import { holdsOut } from "./wind.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Spun = Extract<BattleEvent, { type: "ringSpun" }>;

export function spin(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  { obstacle, hex, spins }: { obstacle: string; hex: Hex; spins: NonNullable<ObstacleDef["spins"]> },
): Step | RuleError {
  const moves = movesAround(rules, before, hex);
  // It would only be a way to walk further
  if (!moves.some(({ id }) => id !== squad.id)) return "noEffect";
  const spun: Spun = { type: "ringSpun", squad: squad.id, obstacle, hex, moves, leaves: spins.leaves };
  const isChasm = (to: Hex) => terrainDef(rules, before.board[hexKey(to)]?.terrain ?? "").chasm === true;
  // Nobody throws themselves over an edge by mistake
  if (moves.some(({ id, to }) => id === squad.id && isChasm(to))) return "noRoom";
  let battle = afterSpin(before, spun);
  const events: BattleEvent[] = [spun];
  for (const { id, from, to } of moves) {
    const target = findSquad(battle, id);
    // Somebody before may have come out of a gate or set something off
    if (!target || !isStanding(target) || !sameHex(target.hex, to)) continue;
    const drop = heightAt(before, from) - heightAt(before, to);
    const after = isChasm(to)
      ? plunge(battle, target, to)
      : id === squad.id
        ? // The end of the turn follows, and with it what the ground does
          arrive(rules, battle, id)
        : landed(rules, battle, id, drop >= CLIFF ? drop : 0);
    battle = after.battle;
    events.push(...after.events);
  }
  return { battle, events };
}

/** Who can move on. Whoever cannot is in the way of the next one, and so on. */
function movesAround(rules: Rules, battle: BattleState, middle: Hex): Spun["moves"] {
  const ring = neighbours(middle);
  // DIRECTIONS go the other way round
  const places = ring.map((from, index) => ({ from, to: ring[(index + 5) % 6] as Hex }));
  const near = places.flatMap(({ from, to }) => {
    const squad = battle.squads.find((one) => isStanding(one) && sameHex(one.hex, from));
    return squad ? [{ squad, from, to }] : [];
  });
  let moving = near.filter(
    ({ squad, from, to }) => !holdsOut(rules, squad) && hasRoom(rules, battle, squad, from, to),
  );
  for (;;) {
    const stay = near.filter((one) => !moving.includes(one));
    const free = moving.filter(({ to }) => !stay.some(({ from }) => sameHex(from, to)));
    if (free.length === moving.length) break;
    moving = free;
  }
  return moving.map(({ squad, from, to }) => ({ id: squad.id, from, to }));
}

/** Whether nothing but another squad could be in the way. */
function hasRoom(rules: Rules, battle: BattleState, squad: Squad, from: Hex, to: Hex): boolean {
  const field = battle.board[hexKey(to)];
  if (!field || battle.obstacles[hexKey(to)] || isBarred(battle, squad.side, hexKey(to))) return false;
  if (moveCostOf(rules, squad.unit, field.terrain) === null && !terrainDef(rules, field.terrain).chasm)
    return false;
  return field.height - heightAt(battle, from) < CLIFF;
}

/** Everybody has moved on, and it can be turned once less. Also for the display, which knows only the event. */
export function afterSpin(battle: BattleState, { hex, moves, leaves }: Omit<Spun, "type">): BattleState {
  const places = new Map(moves.map(({ id, to }) => [id, to]));
  return {
    ...battle,
    obstacles: { ...battle.obstacles, [hexKey(hex)]: leaves },
    squads: battle.squads.map((one) => {
      const to = places.get(one.id);
      return to ? { ...one, hex: to } : one;
    }),
  };
}
