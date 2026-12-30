// What the ground may do to whoever stays there until the enemy's next turn: bridges that are cut loose, snow that comes down
// (ARCHITECTURE §6), geysers that blow, and where those and rafts take somebody. The search sees only the next enemy, and any of them can get to the post or the gong.
import { letGo } from "../../core/battle/avalanche.ts";
import { heldBy } from "../../core/battle/bridge.ts";
import { driftOn } from "../../core/battle/raft.ts";
import { blowSpouts, spoutingAt } from "../../core/battle/spout.ts";
import {
  type BattleState,
  findSquad,
  isStanding,
  type Side,
  type Squad,
  type SquadId,
} from "../../core/battle/state.ts";
import { distance, type Hex, type HexKey, hexKey } from "../../core/hex.ts";
import { obstacleDef, type Rules, terrainDef } from "../../core/rules.ts";

type Speed = (unit: string) => number;

type Kinds = {
  readonly hangs: boolean;
  readonly slips: boolean;
  readonly floats: boolean;
  readonly blows: boolean;
};
/** Asked for every state that is looked at, and most boards have none of them. */
const known = new WeakMap<BattleState["board"], Kinds>();
function kindsOn(rules: Rules, board: BattleState["board"]) {
  const before = known.get(board);
  if (before) return before;
  const ground = [...new Set(Object.values(board).map(({ terrain }) => terrain))].map((id) =>
    terrainDef(rules, id),
  );
  const kinds = {
    hangs: ground.some(({ hangs }) => hangs !== undefined),
    slips: ground.some(({ slips }) => slips !== undefined),
    floats: ground.some(({ floats }) => floats !== undefined),
    blows: ground.some(({ spouts }) => spouts?.blows),
  };
  known.set(board, kinds);
  return kinds;
}

/** Health and shield that squads would lose if an enemy went and did it. Who is not in here has nothing to fear. */
export function perils(rules: Rules, battle: BattleState, speedOf: Speed): ReadonlyMap<SquadId, number> {
  const harms = new Map<SquadId, number>();
  const { hangs, slips, blows } = kindsOn(rules, battle.board);
  if (!hangs && !slips && !blows) return harms;
  const standing = battle.squads.filter(isStanding);
  // As the crow flies, which is good enough for a risk
  const comers = (hex: Hex): readonly Side[] => [
    ...new Set(
      standing.flatMap((one) => (distance(one.hex, hex) <= speedOf(one.unit) + 1 ? [one.side] : [])),
    ),
  ];
  const fear = (sides: readonly Side[], lossOf: (id: SquadId) => number) => {
    for (const { id, side } of standing)
      if (sides.some((one) => one !== side)) harms.set(id, Math.max(harms.get(id) ?? 0, lossOf(id)));
  };
  for (const [key, id] of Object.entries(battle.obstacles)) {
    const hex = battle.board[key as keyof typeof battle.board]?.hex;
    if (!hex) continue;
    const { tethers, booms, blast } = obstacleDef(rules, id);
    if (hangs && tethers) {
      const bridge = new Set(heldBy(rules, battle, hex).map(hexKey));
      const on = standing.filter((one) => bridge.has(hexKey(one.hex)));
      if (on.length > 0)
        fear(comers(hex), (squad) => {
          const one = on.find((other) => other.id === squad);
          return one ? one.health + one.shield : 0;
        });
    }
    if (slips && ((booms && !booms.pulls) || (blast?.attack ?? 0) > 0)) {
      const sides = comers(hex);
      if (sides.length === 0) continue;
      const after = letGo(rules, battle, [hex]);
      if (after.events.length === 0) continue;
      fear(sides, (squad) => {
        const [now, then] = [findSquad(battle, squad), findSquad(after.battle, squad)];
        return now ? now.health + now.shield - (then ? then.health + then.shield : 0) : 0;
      });
    }
  }
  // Nobody has to come for it
  if (blows && isOnSpout(rules, battle)) {
    const after = blowSpouts(rules, battle).battle;
    for (const { id, health, shield } of standing) {
      const then = findSquad(after, id);
      const loss = health + shield - (then ? then.health + then.shield : 0);
      if (loss > 0) harms.set(id, Math.max(harms.get(id) ?? 0, loss));
    }
  }
  return harms;
}

function isOnSpout(rules: Rules, battle: BattleState): boolean {
  const places = new Set(spoutingAt(rules, battle).map(hexKey));
  return battle.squads.some((squad) => isStanding(squad) && places.has(hexKey(squad.hex)));
}

/** Where rafts carry and geysers throw everybody on them at the end of the round. */
export function landings(rules: Rules, battle: BattleState): ReadonlyMap<HexKey, Hex> | null {
  const { floats, blows } = kindsOn(rules, battle.board);
  if (blows && isOnSpout(rules, battle)) {
    const [blown] = blowSpouts(rules, battle).events;
    if (blown?.type === "spoutsBlew") return new Map(blown.moves.map(({ from, to }) => [hexKey(from), to]));
  }
  const drift = floats ? driftOn(rules, battle) : null;
  return drift && new Map(drift.moves.map(({ from, to }) => [hexKey(from), to]));
}

/** How much closer to the enemies a raft or a geyser brings a squad that stays on it. Never less than 0: a raft comes back. */
export function nearer(standing: readonly Squad[], { hex, side }: Squad, to: Hex | undefined): number {
  if (!to) return 0;
  const from = (place: Hex) =>
    Math.min(...standing.flatMap((one) => (one.side === side ? [] : [distance(one.hex, place)])));
  const [now, then] = [from(hex), from(to)];
  return Number.isFinite(now) ? Math.max(0, now - then) : 0;
}
