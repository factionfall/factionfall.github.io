// What the events of a battle leave behind on the board, before the next state of the game has the last word.

import { afterFlood } from "../core/battle/beds.ts";
import { afterBoom } from "../core/battle/boom.ts";
import { afterBoon } from "../core/battle/boons.ts";
import { afterFreeing } from "../core/battle/captive.ts";
import { withTerrain } from "../core/battle/closing.ts";
import { afterFiring } from "../core/battle/engine.ts";
import { afterLeaving, afterTaking } from "../core/battle/fetch.ts";
import { cleared, withFire } from "../core/battle/fire.ts";
import { circlesOf, leaderOf } from "../core/battle/goal.ts";
import { driven } from "../core/battle/hive.ts";
import { afterHurling } from "../core/battle/hurl.ts";
import { afterLoot } from "../core/battle/loot.ts";
import { withoutShades, withShades } from "../core/battle/mist.ts";
import { afterBedding } from "../core/battle/nap.ts";
import { announced, without } from "../core/battle/omen.ts";
import { afterOrder } from "../core/battle/orders.ts";
import { afterPelting } from "../core/battle/pelt.ts";
import { afterPunch } from "../core/battle/punch.ts";
import { afterDrift } from "../core/battle/raft.ts";
import { withoutWall, withWall } from "../core/battle/raise.ts";
import { afterCasting } from "../core/battle/reel.ts";
import { afterReserves } from "../core/battle/reserves.ts";
import type { Changed } from "../core/battle/rhythm.ts";
import { afterRescue, afterSinking } from "../core/battle/sink.ts";
import { afterDigesting } from "../core/battle/snap.ts";
import { afterSparing } from "../core/battle/spare.ts";
import { afterTasting } from "../core/battle/spice.ts";
import { afterSpilling } from "../core/battle/spill.ts";
import { afterSpin } from "../core/battle/spin.ts";
import { afterSpouts } from "../core/battle/spout.ts";
import {
  type BattleState,
  changeSquad,
  findSquad,
  otherSide,
  type Side,
  type SquadId,
} from "../core/battle/state.ts";
import { afterLosing } from "../core/battle/stun.ts";
import { faded, withSummoned } from "../core/battle/summon.ts";
import { afterSwap } from "../core/battle/swap.ts";
import { afterTraining } from "../core/battle/training.ts";
import { afterTurning } from "../core/battle/turncoats.ts";
import { afterWave } from "../core/battle/waves.ts";
import type { BattleEvent } from "../core/commands.ts";
import { distance, type Hex, type HexKey, hexKey } from "../core/hex.ts";
import type { Amounts } from "../story/types.ts";

/** `loot`: what the number counts, if it is not health. Only the story has a word for it. */
export type Label = { readonly hex: Hex; readonly text: string; readonly loot?: Amounts };
export const labelText = ({ text, loot }: Label, lootText?: (loot: Amounts) => string): string =>
  loot && lootText ? lootText(loot) : text;

/** What the board shows after the event. Leaves out what cannot be seen, such as who has already countered. */
export function afterEvent(battle: BattleState, event: BattleEvent): BattleState {
  switch (event.type) {
    case "squadMoved":
    case "squadSlipped":
    case "squadCarried":
      return changeSquad(battle, event.squad, { hex: event.path.at(-1) as Hex });
    case "squadBounced":
    case "squadTossed":
      return changeSquad(battle, event.squad, { hex: event.to });
    case "squadShoved":
      return changeSquad(battle, event.target, { hex: event.path.at(-1) as Hex });
    case "squadScared":
      return changeSquad(battle, event.target, { hex: event.path.at(-1) as Hex });
    case "squadsSwapped":
      return afterSwap(battle, event);
    case "squadPassed":
      return changeSquad(battle, event.squad, { hex: event.to });
    case "squadHit":
      if (event.warded)
        return changeSquad(battle, event.target, {
          ward: (findSquad(battle, event.target)?.ward ?? 1) - 1,
        });
      return lose(battle, event.target, event);
    case "squadFell": {
      const hex = event.deep ? findSquad(battle, event.squad)?.hex : undefined;
      return lose(hex ? cleared(battle, hex) : battle, event.squad, event);
    }
    case "squadHarmed":
    case "squadCrashed":
      return lose(battle, event.squad, event);
    case "swarmCame": {
      const left = event.left === null ? battle : driven(battle, event.left);
      return changeSquad(left, event.squad, { swarm: event.harm });
    }
    case "squadSank":
      return afterSinking(battle, event);
    case "squadSurfaced":
      return changeSquad(battle, event.squad, { sunk: 0 });
    case "squadRescued":
      return afterRescue(battle, event);
    case "swarmLeft":
      return driven(battle, event.squad);
    case "swarmStung":
      return lose(battle, event.squad, event);
    case "poisonHurt": {
      const poison = findSquad(battle, event.squad)?.poison;
      return changeSquad(battle, event.squad, {
        health: event.health,
        poison: poison && poison.turns > 1 ? { ...poison, turns: poison.turns - 1 } : null,
      });
    }
    case "squadHealed":
      return changeSquad(battle, event.target, { health: event.health });
    case "squadShielded":
      return changeSquad(battle, event.target, { shield: event.shield });
    case "squadPoisoned":
      return changeSquad(battle, event.target, { poison: { damage: event.damage, turns: event.turns } });
    case "squadRoused":
      return changeSquad(battle, event.target, { boost: event.percent });
    case "weaponImbued":
      return changeSquad(battle, event.target, { weapon: { attacks: event.attacks, harm: event.harm } });
    case "squadWarded":
      return changeSquad(battle, event.target, { ward: event.hits });
    case "squadRobbed": {
      const { shield, ward, boost } = event;
      const bare = changeSquad(battle, event.target, { shield: 0, ward: 0, boost: 0 });
      return changeSquad(bare, event.squad, { shield, ward, boost });
    }
    case "squadStunned":
      return changeSquad(battle, event.target, { stun: "coming" });
    case "turnLost":
      return afterLosing(battle, event.squad);
    case "spellCast":
      return changeSquad(battle, event.squad, { power: event.power });
    case "terrainChanged": {
      const key = hexKey(event.hex);
      const field = battle.board[key];
      if (!field) return battle;
      return { ...battle, board: { ...battle.board, [key]: { ...field, terrain: event.to } } };
    }
    case "groundGave":
      return { ...battle, board: withTerrain(battle.board, [event.hex], event.to) };
    case "omenSet":
      return announced(battle, event.squad, event.hexes);
    case "omenFell":
      return { ...battle, omens: without(battle, event.squad) };
    case "groundBroke":
    case "ringClosed":
      if (event.to === null) return battle;
      return { ...battle, board: withTerrain(battle.board, event.hexes, event.to) };
    case "bridgeFell":
    case "groundBurnt":
      return { ...battle, board: withTerrain(battle.board, event.hexes, event.to) };
    case "stonesFell":
      return { ...battle, board: withTerrain(battle.board, event.changed, event.to) };
    case "groundTurned":
    case "groundGrew":
      return { ...battle, board: withChanges(battle.board, event.changed) };
    case "leverPulled": {
      const { [hexKey(event.hex)]: _, ...others } = battle.obstacles;
      return { ...battle, board: withChanges(battle.board, event.changed), obstacles: others };
    }
    case "lootTaken":
      return afterLoot(battle, event);
    case "captiveFreed":
      return afterFreeing(battle, event);
    case "engineFired":
      return afterFiring(battle, event);
    case "floodCame":
    case "snowSlid":
      return afterFlood(battle, event);
    case "raftsDrifted":
      return afterDrift(battle, event);
    case "burdenTaken":
      return afterTaking(battle, event);
    case "burdenLeft":
      return afterLeaving(battle, event);
    case "dollPricked": {
      const { [hexKey(event.hex)]: _, ...others } = battle.obstacles;
      const { leaves } = event;
      return { ...battle, obstacles: leaves === null ? others : { ...others, [hexKey(event.hex)]: leaves } };
    }
    case "obstacleStruck":
      if (event.leaves === null) return battle;
      return { ...battle, obstacles: { ...battle.obstacles, [hexKey(event.hex)]: event.leaves } };
    case "mirrorTurned":
    case "glassTurned":
    case "fuseLit":
    case "totemTurned":
    case "sleeperStirred":
    case "plantSnapped":
      return { ...battle, obstacles: { ...battle.obstacles, [hexKey(event.hex)]: event.leaves } };
    case "plantsDigested":
      return afterDigesting(battle, event);
    case "squadHurled":
      return afterHurling(battle, event);
    case "glovePunched":
      return afterPunch(battle, event);
    case "cakeThrown":
      return afterPelting(battle, event);
    case "hookCast":
      return afterCasting(battle, event);
    case "potTasted":
      return afterTasting(battle, event);
    case "bedUsed":
      return afterBedding(battle, event);
    case "tubSpilled":
      return afterSpilling(battle, event);
    case "hitSpared":
      return afterSparing(battle, event);
    case "spoutsBlew":
      return afterSpouts(battle, event);
    case "ringSpun":
      return afterSpin(battle, event);
    case "boomSounded":
      return afterBoom(battle, event);
    case "orderGiven":
      return afterOrder(battle, event);
    case "waveCame":
      return afterWave(battle, event);
    case "reservesCame":
      return afterReserves(battle, event);
    case "boonTaken":
      return afterBoon(battle, event);
    case "squadTrained":
      return afterTraining(battle, event);
    case "barrierRaised": {
      const { side, until } = event;
      const raised = event.hexes.map((hex) => [hexKey(hex), { side, until }]);
      return { ...battle, barriers: { ...battle.barriers, ...Object.fromEntries(raised) } };
    }
    case "wallRaised":
      return withWall(battle, event);
    case "squadSummoned":
      return withSummoned(battle, event);
    case "hexesDarkened":
    case "steamRose":
      return withShades(battle, event);
    case "darknessLifted":
      return withoutShades(battle, event.hexes);
    case "moraleFull":
    case "lightShone":
      return battle;
    case "squadFaded":
      return faded(battle, event.squad);
    case "wallCrumbled":
      return withoutWall(battle, event.hexes);
    case "barriersFell": {
      const gone = new Set<string>(event.hexes.map(hexKey));
      const left = Object.entries(battle.barriers).filter(([key]) => !gone.has(key));
      return { ...battle, barriers: Object.fromEntries(left) };
    }
    case "roundStarted":
      return { ...battle, round: event.round };
    case "turnStarted": {
      const now = { ...battle, active: event.squad };
      return findSquad(battle, event.squad)?.defending
        ? changeSquad(now, event.squad, { defending: false })
        : now;
    }
    case "squadDefended":
      return changeSquad(battle, event.squad, { defending: true });
    case "sideRetreated":
      return changeSquad(battle, event.squad, { health: event.health });
    case "battleEnded":
      return { ...battle, winner: event.winner };
    case "obstacleRolled": {
      const { [hexKey(event.path[0] as Hex)]: _, ...others } = battle.obstacles;
      const goal = hexKey(event.path.at(-1) as Hex);
      return {
        ...battle,
        obstacles: event.lost ? others : { ...others, [goal]: event.leaves ?? event.obstacle },
      };
    }
    // It has stopped before whatever it hits
    case "obstacleRammed":
      return battle;
    // Back on its rack
    case "boomerangThrown":
      return battle;
    case "obstacleBurst":
    case "obstacleToppled":
    case "obstacleBroken": {
      const { [hexKey(event.hex)]: _, ...others } = battle.obstacles;
      return { ...battle, obstacles: others };
    }
    case "fireSpread":
      return { ...battle, fires: withFire(battle.fires, event.hexes, event) };
    case "firesOut": {
      const gone = new Set<string>(event.hexes.map(hexKey));
      const left = Object.entries(battle.fires).filter(([key]) => !gone.has(key));
      return { ...battle, fires: Object.fromEntries(left) };
    }
    case "pointWon": {
      const { goal } = battle;
      if (!goal) return battle;
      return { ...battle, goal: { ...goal, points: { ...goal.points, [event.side]: event.points } } };
    }
    case "trapSet": {
      const { side, harm } = event;
      return { ...battle, traps: { ...battle.traps, [hexKey(event.hex)]: { side, harm } } };
    }
    case "trapSprung": {
      const { [hexKey(event.hex)]: _, ...traps } = battle.traps;
      return lose({ ...battle, traps }, event.squad, event);
    }
    case "squadsTurned":
      return afterTurning(battle, event);
    case "taskDone":
    case "areaStruck":
    case "windBlew":
    case "mistMoved":
    case "squadRouted":
    case "squadWaited":
      return battle;
  }
}

/** Each circle, and who has more squads in it. Also where somebody has to arrive, which belongs to those they come with. */
export function circlePlaces(battle: BattleState): { hexes: Hex[]; holder: Side | null }[] {
  const { board, task } = battle;
  const placesOf = (keys: Iterable<HexKey>) => [...keys].flatMap((key) => board[key]?.hex ?? []);
  return [
    ...circlesOf(battle).map(({ hexes, lead }) => ({ hexes: placesOf(hexes), holder: leaderOf(lead) })),
    ...(task?.kind === "escort" || task?.kind === "fetch"
      ? [{ hexes: placesOf(task.to), holder: task.side }]
      : []),
    // Belongs to those who guard it
    ...(task?.kind === "raze" ? [{ hexes: placesOf(task.at), holder: otherSide(task.side) }] : []),
  ];
}

/** Everything that brings points, the middle first. */
export function goalHexes({ goal, board }: BattleState): Hex[] {
  const hexes = (goal?.hexes ?? []).flatMap((key) => board[key]?.hex ?? []);
  const farthest = (hex: Hex) => Math.max(...hexes.map((other) => distance(hex, other)));
  return hexes.sort((a, b) => farthest(a) - farthest(b));
}

/** So many of them at most, from all over the list. */
export const spread = (hexes: readonly Hex[], most: number): readonly Hex[] =>
  hexes.length <= most
    ? hexes
    : Array.from({ length: most }, (_, index) => hexes[Math.floor((index * hexes.length) / most)] as Hex);

function lose(
  battle: BattleState,
  id: SquadId,
  { health, absorbed }: { readonly health: number; readonly absorbed: number },
): BattleState {
  return changeSquad(battle, id, { health, shield: (findSquad(battle, id)?.shield ?? 0) - absorbed });
}

export function labelsOf(battle: BattleState, events: readonly BattleEvent[]): Label[] {
  const label = (id: SquadId, text: string) => {
    const squad = findSquad(battle, id);
    return squad ? [{ hex: squad.hex, text }] : [];
  };
  return events.flatMap((event) => {
    if (event.type === "pointWon")
      return goalHexes(battle)
        .slice(0, 1)
        .map((hex) => ({ hex, text: "+1" }));
    if (event.type === "lootTaken")
      return [
        {
          ...{ hex: event.hex, loot: event.loot },
          text: `+${Object.values(event.loot).reduce((sum, one) => sum + one, 0)}`,
        },
      ];
    if (event.type === "squadStunned") return label(event.target, "✷");
    if (event.type === "turnLost") return label(event.squad, "✷");
    if (event.type === "squadHit")
      return label(event.target, event.warded || event.spared ? "❖" : `−${event.damage}`);
    if (
      event.type === "squadFell" ||
      event.type === "squadHarmed" ||
      event.type === "squadCrashed" ||
      event.type === "trapSprung" ||
      event.type === "poisonHurt" ||
      event.type === "swarmStung" ||
      event.type === "sideRetreated"
    ) {
      return label(event.squad, `−${event.damage}`);
    }
    return event.type === "squadHealed" ? label(event.target, `+${event.amount}`) : [];
  });
}

function withChanges(before: BattleState["board"], changed: Changed): BattleState["board"] {
  let board = before;
  for (const { hex, to } of changed) board = withTerrain(board, [hex], to);
  return board;
}
