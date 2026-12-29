// Rafts (GAME_DESIGN §6): firm ground that floats over deep water, a little after each round, and takes along whoever and whatever is on
// it. Where it can go no further it turns around. Everybody can count along: when is it at the shore, and who is on it by then?
import type { BattleEvent } from "../commands.ts";
import { DIRECTIONS, type Hex, type HexKey, hexKey, neighbours } from "../hex.ts";
import { type Rules, terrainDef } from "../rules.ts";
import { withTerrain } from "./closing.ts";
import { type BattleState, isStanding } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
export type Drift = Extract<BattleEvent, { type: "raftsDrifted" }>;
type Afloat = Pick<BattleState, "board" | "obstacles" | "squads">;

const onFrom = ({ q, r }: Hex, to: number, steps: number): Hex => {
  const way = DIRECTIONS[to] as Hex;
  return { q: q + way.q * steps, r: r + way.r * steps };
};

/** Hexes of the same raft: they hang together and go the same way. */
function raftsOn(rules: Rules, { board }: Pick<BattleState, "board">): readonly (readonly Hex[])[] {
  const seen = new Set<HexKey>();
  return Object.values(board).flatMap(({ hex: start, terrain }) => {
    if (!terrainDef(rules, terrain).floats || seen.has(hexKey(start))) return [];
    seen.add(hexKey(start));
    const raft = [start];
    // Grows while it is walked through
    for (const hex of raft)
      for (const next of neighbours(hex)) {
        if (seen.has(hexKey(next)) || board[hexKey(next)]?.terrain !== terrain) continue;
        seen.add(hexKey(next));
        raft.push(next);
      }
    return [raft];
  });
}

/** Where every raft will be after this round, and what is left where it was. Null: nothing here floats. */
export function driftOn(rules: Rules, battle: Afloat): Drift | null {
  const board: Record<HexKey, string> = {};
  const moves: { from: Hex; to: Hex; terrain: string }[] = [];
  const left: { hex: Hex; to: string }[] = [];
  const terrainOf = (hex: Hex) => board[hexKey(hex)] ?? battle.board[hexKey(hex)]?.terrain;
  const taken = (hex: Hex) =>
    battle.obstacles[hexKey(hex)] !== undefined ||
    battle.squads.some((squad) => isStanding(squad) && hexKey(squad.hex) === hexKey(hex));
  for (const raft of raftsOn(rules, battle)) {
    const own = new Set(raft.map(hexKey));
    const terrain = raft[0] && battle.board[hexKey(raft[0])]?.terrain;
    const first = terrain === undefined ? undefined : terrainDef(rules, terrain).floats;
    if (!first || terrain === undefined) continue;
    const back = terrainDef(rules, first.back).floats;
    const farOf = ({ to, distance, over }: typeof first) => {
      let steps = 0;
      const isFree = (hex: Hex) => own.has(hexKey(hex)) || (terrainOf(hex) === over && !taken(hex));
      while (steps < distance && raft.every((hex) => isFree(onFrom(hex, to, steps + 1)))) steps++;
      return steps;
    };
    const ahead = farOf(first);
    // It does not wait for a round at the shore: whoever has missed it knows when it will be back
    const [floats, steps, as] =
      ahead > 0 || !back ? [first, ahead, terrain] : [back, farOf(back), first.back];
    if (steps === 0) continue;
    const goals = raft.map((from) => ({ from, to: onFrom(from, floats.to, steps), terrain: as }));
    const now = new Set(goals.map(({ to }) => hexKey(to)));
    for (const hex of raft) {
      if (now.has(hexKey(hex))) continue;
      left.push({ hex, to: floats.over });
      board[hexKey(hex)] = floats.over;
    }
    for (const { to } of goals) board[hexKey(to)] = as;
    moves.push(...goals);
  }
  return moves.length > 0 ? { type: "raftsDrifted", moves, left } : null;
}

/** Also for the display, which knows only the event. */
export function afterDrift(battle: BattleState, { moves, left }: Omit<Drift, "type">): BattleState {
  const goals = new Map(moves.map(({ from, to }) => [hexKey(from), to]));
  const changed = [...left, ...moves.map(({ to, terrain }) => ({ hex: to, to: terrain }))];
  const board = changed.reduce((now, { hex, to }) => withTerrain(now, [hex], to), battle.board);
  /** What lies on a raft goes with it. */
  const carried = <Value>(things: Readonly<Record<HexKey, Value>>): Record<HexKey, Value> =>
    Object.fromEntries(
      (Object.entries(things) as [HexKey, Value][]).map(([key, thing]) => {
        const to = goals.get(key);
        return [to ? hexKey(to) : key, thing];
      }),
    );
  return {
    ...battle,
    board,
    obstacles: carried(battle.obstacles),
    fires: carried(battle.fires),
    traps: carried(battle.traps),
    squads: battle.squads.map((squad) => {
      const to = goals.get(hexKey(squad.hex));
      return to ? { ...squad, hex: to } : squad;
    }),
  };
}

/** A round has begun: all of them drift a little further. */
export function driftRafts(rules: Rules, battle: BattleState): Step {
  const drifted = driftOn(rules, battle);
  return drifted ? { battle: afterDrift(battle, drifted), events: [drifted] } : { battle, events: [] };
}
