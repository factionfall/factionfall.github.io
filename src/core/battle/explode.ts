// Whatever goes off on the board (GAME_DESIGN §6): whom it reaches, what else goes off or breaks, and what is left of the ground.
import type { BurnDef, PoisonDef } from "../../story/types.ts";
import type { BattleEvent } from "../commands.ts";
import { distance, type Hex, hexKey, line, neighbours, sameHex } from "../hex.ts";
import { obstacleDef, type Rules, terrainDef } from "../rules.ts";
import { burstDamageOf } from "./attack.ts";
import { letGo } from "./avalanche.ts";
import { release } from "./beds.ts";
import { dropBridges, heldBy } from "./bridge.ts";
import { giveWayAt, poisoned, routed, struck } from "./effects.ts";
import { ignite } from "./fire.ts";
import { coverGround } from "./freeze.ts";
import { loose } from "./hive.ts";
import { type Luck, withLuck } from "./luck.ts";
import { withShades } from "./mist.ts";
import { type BattleState, findSquad, isStanding, type Squad } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

export function hexesAround(battle: BattleState, center: Hex, radius: number): Hex[] {
  return Object.values(battle.board)
    .map(({ hex }) => hex)
    .filter((hex) => distance(hex, center) <= radius);
}

/** One hex on in this direction, if `to` is right beside `from`. */
export const stepFrom = (from: Hex, to: Hex): Hex => ({ q: to.q - from.q, r: to.r - from.r });

/** Straight away from the middle of a blast. Null: right in it, so it stays upright. */
function awayFrom(middle: Hex | undefined, hex: Hex): Hex | null {
  const before = middle && line(hex, middle)[1];
  return before ? stepFrom(before, hex) : null;
}

/** What a column on `foot` falls on. Empty: it cannot fall there. */
function fallOf({ board }: BattleState, foot: Hex, way: Hex, reach: number): Hex[] {
  const hexes: Hex[] = [];
  for (let steps = 1; steps <= reach; steps++) {
    const hex = { q: foot.q + way.q * steps, r: foot.r + way.r * steps };
    const field = board[hexKey(hex)];
    if (!field || field.height > (board[hexKey(foot)]?.height ?? 0)) break;
    hexes.push(hex);
  }
  return hexes;
}

/** With all wet ground that hangs together with one of them: there a shock goes on and on. */
function conducted(rules: Rules, { board }: BattleState, first: readonly Hex[]): Hex[] {
  const isWet = (hex: Hex) => {
    const field = board[hexKey(hex)];
    return field !== undefined && terrainDef(rules, field.terrain).wet === true;
  };
  const hexes = [...first];
  const seen = new Set(hexes.map(hexKey));
  // Grows while it is walked through
  for (const hex of hexes) {
    if (!isWet(hex)) continue;
    for (const next of neighbours(hex)) {
      if (seen.has(hexKey(next)) || !isWet(next)) continue;
      seen.add(hexKey(next));
      hexes.push(next);
    }
  }
  return hexes;
}

type Area = {
  readonly hexes: readonly Hex[];
  readonly damage: (target: Squad) => number;
  /** The obstacle it comes from, if nobody has done it. */
  readonly from?: string;
  /** Only a shot at the obstacle that stands there. */
  readonly shot?: boolean;
  readonly burn?: BurnDef;
  readonly poison?: PoisonDef;
  /** What the ground turns into. */
  readonly to?: string;
  /** Rounds that smoke lies there. */
  readonly smokes?: number;
  /** Where it throws over what can fall: one step, or away from its middle. */
  readonly way?: Hex;
  readonly middle?: Hex;
  /** Rotten ground does not survive it. */
  readonly shakes?: boolean;
  /** Snow on a slope does not stay where it is. */
  readonly loud?: boolean;
};

/** The obstacle on this hex goes off. */
export function burst(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  hex: Hex,
  shot: boolean,
  luck: Luck,
): Step {
  return explode(rules, battle, squad, { hexes: [hex], damage: () => 0, shot }, luck);
}

/**
 * Whatever `first` reaches: squads are hurt, obstacles break or go off, and those reach further. However many blasts
 * reach a squad, only the strongest counts. All of it is worked out from the battle before. `squad`: null if nobody did it just now.
 */
export function explode(
  rules: Rules,
  before: BattleState,
  squad: Squad | null,
  first: Area,
  luck: Luck,
): Step {
  const by = squad?.id ?? null;
  const areas: Area[] = [first];
  const events: BattleEvent[] = [];
  const obstacles = { ...before.obstacles };
  let broken = false;
  const cut: Hex[] = [];
  const hives: { readonly hex: Hex; readonly swarms: number }[] = [];
  // Grows while it is walked through
  for (const { hexes, shot = false, way, middle } of areas) {
    for (const hex of hexes) {
      const obstacle = obstacles[hexKey(hex)];
      if (!obstacle) continue;
      const { blast, breaks, yields, topples, holds, swarms, tethers } = obstacleDef(rules, obstacle);
      if (topples) {
        const on = way ?? awayFrom(middle, hex);
        const fallen = on ? fallOf(before, hex, on, topples.reach) : [];
        if (!on || fallen.length === 0) continue;
        delete obstacles[hexKey(hex)];
        const damage = (other: Squad) => burstDamageOf(rules, before, other, topples.attack);
        areas.push({ hexes: fallen, damage, shakes: true, way: on });
        events.push({ type: "obstacleToppled", squad: by, obstacle, hex, hexes: fallen });
        continue;
      }
      if (!blast && !breaks && !yields && !holds && !swarms && !tethers) continue;
      if (tethers) cut.push(...heldBy(rules, before, hex));
      if (swarms) hives.push({ hex, swarms });
      if (holds) broken = true;
      delete obstacles[hexKey(hex)];
      if (!blast) {
        events.push({ type: "obstacleBroken", obstacle, hex });
        continue;
      }
      const { attack, burn, poison, to, smokes, shocks = false } = blast;
      const around = hexesAround(before, hex, blast.radius);
      const reached = shocks ? conducted(rules, before, around) : around;
      const damage = (other: Squad) => (attack > 0 ? burstDamageOf(rules, before, other, attack) : 0);
      const shakes = attack > 0 && !shocks;
      const more = {
        ...(burn && { burn }),
        ...(poison && { poison }),
        ...(to && { to }),
        ...(smokes && { smokes }),
      };
      areas.push({ hexes: reached, damage, shakes, loud: attack > 0, middle: hex, ...more });
      events.push({
        ...{ type: "obstacleBurst", squad: by, obstacle, hex, hexes: reached, shot },
        ...(attack === 0 && { gentle: true }),
        ...(shocks && { shocks: true as const }),
      });
    }
  }
  let battle: BattleState = events.length > 0 ? { ...before, obstacles } : before;
  const strongest = strongestHits(before, areas);
  for (const other of before.squads) {
    const damage = strongest.get(other.id);
    if (!damage) continue;
    const hit = struck(battle, other.id, withLuck(before, damage, luck, false));
    battle = hit.battle;
    const cause = first.from ?? events.find((event) => event.type === "obstacleBurst")?.obstacle;
    events.push(
      by === null
        ? { type: "squadHarmed", squad: other.id, terrain: null, ...(cause && { by: cause }), ...hit.loss }
        : { type: "squadHit", squad: by, target: other.id, ...hit.loss, counter: false },
      ...routed(hit.loss.health, other.id),
    );
  }
  for (const { hexes, burn, poison, to, smokes } of areas) {
    for (const { id, hex } of poison ? before.squads : []) {
      const other = findSquad(battle, id);
      if (!poison || !other || !isStanding(other) || !hexes.some((one) => sameHex(one, hex))) continue;
      const after = poisoned(battle, by ?? id, other, poison);
      if (!after) continue;
      battle = after.battle;
      events.push(...after.events);
    }
    if (to) {
      const covered = coverGround(rules, battle, hexes, to);
      battle = covered.battle;
      events.push(...covered.events);
    }
    if (smokes) {
      const covered = hexes.filter((hex) => {
        const field = battle.board[hexKey(hex)];
        return field && terrainDef(rules, field.terrain).moveCost !== null;
      });
      const rose = { type: "steamRose", hexes: covered, until: battle.round + smokes, smoke: true } as const;
      battle = withShades(battle, rose);
      events.push(rose);
    }
    if (!burn) continue;
    const lit = ignite(rules, battle, hexes, burn);
    battle = lit.battle;
    events.push(...lit.events);
  }
  // Last of all, and once for each hex, however many blasts have reached it
  const shaken = areas.flatMap(({ hexes, shakes }) => (shakes ? hexes : []));
  for (const hex of new Map(shaken.map((one) => [hexKey(one), one])).values()) {
    const given = giveWayAt(rules, battle, hex, null);
    battle = given.battle;
    events.push(...given.events);
  }
  const fallen = dropBridges(rules, battle, cut);
  battle = fallen.battle;
  events.push(...fallen.events);
  for (const { hex, swarms } of hives) {
    // Whoever the blast has taken needs no bees any more
    const after = loose(battle, hex, swarms);
    battle = after.battle;
    events.push(...after.events);
  }
  const slid = letGo(
    rules,
    battle,
    areas.flatMap(({ hexes, loud }) => (loud ? hexes : [])),
  );
  battle = slid.battle;
  events.push(...slid.events);
  if (!broken) return { battle, events };
  // The water needs longer than the blast
  const flooded = release(rules, battle, by);
  return { battle: flooded.battle, events: [...events, ...flooded.events] };
}

function strongestHits({ squads }: BattleState, areas: readonly Area[]): Map<string, number> {
  const strongest = new Map<string, number>();
  for (const { hexes, damage } of areas) {
    const reached = new Set(hexes.map(hexKey));
    for (const other of squads) {
      if (!isStanding(other) || !reached.has(hexKey(other.hex))) continue;
      strongest.set(other.id, Math.max(strongest.get(other.id) ?? 0, damage(other)));
    }
  }
  return strongest;
}
