// Battle commands: checks, effects and the change of turns.
import type { BattleCommand, BattleEvent, RuleError } from "../commands.ts";
import type { Rules } from "../rules.ts";
import { abilityTargets, applyAbility } from "./abilities.ts";
import { attackTargets, canReach, strike } from "./attack.ts";
import { endBarriers } from "./barrier.ts";
import { boonsNow, takeBoon } from "./boons.ts";
import { closeRing } from "./closing.ts";
import { endOnGround } from "./current.ts";
import { endShades } from "./darken.ts";
import { stir } from "./doze.ts";
import { scorched, startTurn } from "./effects.ts";
import { putDown } from "./fetch.ts";
import { endFires } from "./fire.ts";
import { burnDown } from "./fuse.ts";
import { arrive } from "./gate.ts";
import { countPoint } from "./goal.ts";
import { drivesOff, sting, swarmOn } from "./hive.ts";
import { shine } from "./light.ts";
import { evenLuck, type Luck } from "./luck.ts";
import { rollIn } from "./mist.ts";
import { withMorale } from "./morale.ts";
import { movePath, moveTargets, throughFire } from "./move.ts";
import { hitObstacle, obstacleTargets } from "./obstacles.ts";
import { omenFalls, takeAim } from "./omen.ts";
import { turnQueue } from "./order.ts";
import { giveOrder, orderRefusal } from "./orders.ts";
import { driftRafts } from "./raft.ts";
import { endWalls } from "./raise.ts";
import { awaits, callReserves } from "./reserves.ts";
import { retreat, retreatRefusal } from "./retreat.ts";
import { turnGround } from "./rhythm.ts";
import { rescue, rescueTargets, STUCK, surface, surfaces } from "./sink.ts";
import { bite, digest } from "./snap.ts";
import { castSpell, spellTargets } from "./spells.ts";
import { blowSpouts } from "./spout.ts";
import { growGround } from "./spreading.ts";
import {
  type BattleState,
  changeSquad,
  findSquad,
  isStanding,
  otherSide,
  type Side,
  type Squad,
} from "./state.ts";
import { fallStones } from "./strikes.ts";
import { loseTurn } from "./stun.ts";
import { fadeCalled } from "./summon.ts";
import { taskWinner } from "./task.ts";
import { train, traineesOf, trainingsNow } from "./training.ts";
import { turnCoats } from "./turncoats.ts";
import { breakGround } from "./upheaval.ts";
import { nextWave } from "./waves.ts";
import { blow } from "./wind.ts";

type BattleResult =
  | { readonly ok: true; readonly battle: BattleState; readonly events: readonly BattleEvent[] }
  | { readonly ok: false; readonly reason: RuleError };

const illegal = (reason: RuleError): BattleResult => ({ ok: false, reason });

/** Without `luck`, hits do what they do on average: only a real move in a game has any. */
export function applyBattle(
  rules: Rules,
  battle: BattleState,
  command: BattleCommand,
  luck: Luck = evenLuck,
): BattleResult {
  const result = carryOut(rules, battle, command, luck);
  return result.ok ? { ok: true, ...withMorale(rules, result.battle, result.events) } : result;
}

function carryOut(rules: Rules, battle: BattleState, command: BattleCommand, luck: Luck): BattleResult {
  if (battle.winner) return illegal("battleOver");
  const squad = findSquad(battle, command.squad);
  if (!squad || squad.id !== battle.active) return illegal("notActive");

  switch (command.type) {
    case "moveSquad": {
      if (battle.moved) return illegal("alreadyMoved");
      const path = movePath(rules, battle, squad, command.to);
      const leap = path ? null : throughFire(rules, battle, squad, command.to);
      const way = path?.hexes ?? leap?.path;
      if (!way) return illegal(squad.sunk >= STUCK ? "stuck" : "unreachable");
      const burnt = scorched(rules, battle, squad, way);
      const { walked } = burnt;
      // The hex from the path, not from the command: commands may come from another device
      const hex = leap?.to ?? walked.at(-1) ?? squad.hex;
      const shaken = squad.swarm > 0 && walked.some((one) => drivesOff(rules, battle, one));
      const surfaced = surfaces(rules, battle, squad, [...walked, hex]);
      const there = changeSquad(burnt.battle, squad.id, {
        hex,
        ...(shaken && { swarm: 0 }),
        ...(surfaced && { sunk: 0 }),
      });
      const after = { ...there, moved: true };
      // Whoever has fallen on the way sets off nothing any more
      const caught = findSquad(after, squad.id)?.health
        ? arrive(rules, after, squad.id)
        : { battle: after, events: [] };
      const events: BattleEvent[] = [
        ...(walked.length > 1 ? [{ type: "squadMoved", squad: squad.id, path: walked } as const] : []),
        ...(leap
          ? [{ type: "squadPassed", squad: squad.id, from: walked.at(-1) ?? hex, to: hex } as const]
          : []),
        ...burnt.events,
        ...(shaken ? [{ type: "swarmLeft", squad: squad.id } as const] : []),
        ...(surfaced ? [{ type: "squadSurfaced", squad: squad.id } as const] : []),
        ...caught.events,
      ];
      if (!findSquad(caught.battle, squad.id)?.health) return nextTurn(rules, battle, caught.battle, events);
      // Somebody may have been thrown off a seesaw and over an edge, and was the last one
      if (winnerOf(caught.battle)) return nextTurn(rules, battle, caught.battle, events);
      const broken = settle(rules, battle, caught.battle);
      events.push(...broken.events);
      // A plant can have bitten too hard
      if (!findSquad(broken.battle, squad.id)?.health || winnerOf(broken.battle))
        return nextTurn(rules, broken.battle, broken.battle, events);
      return { ok: true, battle: broken.battle, events };
    }
    case "attack": {
      const target = findSquad(battle, command.target);
      if (!target || !isStanding(target) || target.side === squad.side) return illegal("noTarget");
      if (!canReach(rules, battle, squad, target)) return illegal("outOfRange");
      const result = strike(rules, battle, squad, target, luck);
      return nextTurn(rules, battle, result.battle, result.events);
    }
    case "useAbility": {
      const result = applyAbility(rules, battle, squad, command.ability, command.target, luck);
      return typeof result === "string"
        ? illegal(result)
        : nextTurn(rules, battle, result.battle, result.events);
    }
    case "hitObstacle": {
      const result = hitObstacle(rules, battle, squad, command.target, luck);
      return typeof result === "string"
        ? illegal(result)
        : nextTurn(rules, battle, result.battle, result.events);
    }
    case "rescueSquad": {
      const target = findSquad(battle, command.target);
      const result = target ? rescue(rules, battle, squad, target) : "noTarget";
      return typeof result === "string"
        ? illegal(result)
        : nextTurn(rules, battle, result.battle, result.events);
    }
    case "castSpell": {
      const result = castSpell(rules, battle, squad, command.spell, command.target, luck);
      return typeof result === "string"
        ? illegal(result)
        : nextTurn(rules, battle, result.battle, result.events);
    }
    case "giveOrder": {
      const given = giveOrder(rules, battle, squad);
      if (typeof given === "string") return illegal(given);
      const broken = settle(rules, battle, given.battle);
      const came = nextWave(rules, broken.battle, false);
      const called = callReserves(rules, came?.battle ?? broken.battle, false);
      const after = called.battle;
      const events = [...given.events, ...broken.events, ...(came?.events ?? []), ...called.events];
      const winner = winnerOf(after);
      if (winner)
        return {
          ok: true,
          battle: { ...after, winner },
          events: [...events, ...overBy(after, winner)],
        };
      // What breaks around a leader can take whoever has given it
      if (!findSquad(after, squad.id)?.health) return nextTurn(rules, after, after, events);
      return { ok: true, battle: after, events };
    }
    case "takeBoon": {
      const taken = takeBoon(rules, battle, squad, command.boon);
      return typeof taken === "string"
        ? illegal(taken)
        : { ok: true, battle: taken.battle, events: taken.events };
    }
    case "trainSquad": {
      const done = train(rules, battle, squad, command.target, command.growth);
      return typeof done === "string"
        ? illegal(done)
        : { ok: true, battle: done.battle, events: [done.event] };
    }
    case "wait": {
      const reason = waitRefusal(rules, battle, squad);
      if (reason) return illegal(reason);
      return nextTurn(rules, battle, battle, [{ type: "squadWaited", squad: squad.id }], { waited: true });
    }
    case "endTurn": {
      if (battle.moved) return nextTurn(rules, battle, battle, []);
      const events: BattleEvent[] = [{ type: "squadDefended", squad: squad.id }];
      return nextTurn(rules, battle, battle, events, { acted: true, defending: true });
    }
    case "retreat": {
      const reason = retreatRefusal(battle);
      if (reason) return illegal(reason);
      const left = retreat(rules, battle, squad.side);
      const winner = otherSide(squad.side);
      const events: BattleEvent[] = [...left.events, { type: "battleEnded", winner }];
      return { ok: true, battle: { ...left.battle, winner }, events };
    }
  }
}

/** Everything the active squad can do, in a fixed order. */
export function legalBattleCommands(rules: Rules, battle: BattleState): BattleCommand[] {
  const squad = findSquad(battle, battle.active);
  if (battle.winner || !squad) return [];
  const moves = battle.moved ? [] : moveTargets(rules, battle, squad);
  return [
    ...moves.map((to): BattleCommand => ({ type: "moveSquad", squad: squad.id, to })),
    ...attackTargets(rules, battle, squad).map(
      (target): BattleCommand => ({ type: "attack", squad: squad.id, target: target.id }),
    ),
    ...rescueTargets(rules, battle, squad).map(
      (target): BattleCommand => ({ type: "rescueSquad", squad: squad.id, target: target.id }),
    ),
    ...obstacleTargets(rules, battle, squad).map(
      (target): BattleCommand => ({ type: "hitObstacle", squad: squad.id, target }),
    ),
    ...abilityTargets(rules, battle, squad).map(
      (use): BattleCommand => ({ type: "useAbility", squad: squad.id, ...use }),
    ),
    ...spellTargets(rules, battle, squad).map(
      (cast): BattleCommand => ({ type: "castSpell", squad: squad.id, ...cast }),
    ),
    ...(orderRefusal(rules, battle, squad.side) ? [] : [{ type: "giveOrder", squad: squad.id } as const]),
    ...boonsNow(rules, battle, squad).map(
      ({ id }): BattleCommand => ({ type: "takeBoon", squad: squad.id, boon: id }),
    ),
    ...traineesOf(battle, squad).flatMap(({ id: target }) =>
      trainingsNow(rules).map(
        ({ id: growth }): BattleCommand => ({ type: "trainSquad", squad: squad.id, target, growth }),
      ),
    ),
    { type: "endTurn", squad: squad.id },
    ...(waitRefusal(rules, battle, squad) ? [] : [{ type: "wait", squad: squad.id } as const]),
    ...(retreatRefusal(battle) ? [] : [{ type: "retreat", squad: squad.id } as const]),
  ];
}

function waitRefusal(rules: Rules, battle: BattleState, squad: Squad): RuleError | null {
  if (battle.moved) return "alreadyMoved";
  if (squad.waited) return "alreadyWaited";
  return turnQueue(rules, battle).current.length > 1 ? null : "nobodyLeft";
}

/** `start`: as it was before the command. `ending`: what becomes of the squad whose turn is over. */
function nextTurn(
  rules: Rules,
  start: BattleState,
  before: BattleState,
  soFar: readonly BattleEvent[],
  ending: Partial<Squad> = { acted: true },
): BattleResult {
  // Nobody is woken any more by the blow that has decided the battle
  const woken = winnerOf(before) ? { battle: before, events: [] } : stir(rules, start, before, soFar);
  let battle: BattleState = { ...changeSquad(woken.battle, before.active, ending), moved: false };
  // Whoever waits is not done yet and may still get away
  const rested = ending.acted ? endOnGround(rules, battle, battle.active) : { battle, events: [] };
  const broken = settle(rules, start, rested.battle);
  const aimed = ending.acted
    ? takeAim(rules, broken.battle, before.active)
    : { battle: broken.battle, events: [] };
  battle = aimed.battle;
  const events = [...soFar, ...woken.events, ...rested.events, ...broken.events, ...aimed.events];

  // More than once only if poison routs the squad whose turn begins, if its blow comes down first, or if it is stunned
  for (;;) {
    const cleared = nextWave(rules, battle, false);
    if (cleared) {
      battle = cleared.battle;
      events.push(...cleared.events);
    }
    const called = callReserves(rules, battle, false);
    battle = called.battle;
    events.push(...called.events);
    const winner = winnerOf(battle);
    if (winner) {
      events.push(...overBy(battle, winner));
      return { ok: true, battle: { ...battle, winner }, events };
    }

    let [next] = turnQueue(rules, battle).current;
    if (!next) {
      const fresh = { acted: false, waited: false, countered: false };
      const squads = battle.squads.map((squad) => ({ ...squad, ...fresh }));
      battle = { ...battle, squads, round: battle.round + 1 };
      events.push({ type: "roundStarted", round: battle.round });
      if (battle.deadline !== null && battle.round > battle.deadline) {
        events.push({ type: "battleEnded", winner: "defender" });
        return { ok: true, battle: { ...battle, winner: "defender" }, events };
      }
      // Before anything falls or breaks: the round in which that happens does not count any more
      const held = taskWinner(battle);
      if (held) {
        events.push(...overBy(battle, held));
        return { ok: true, battle: { ...battle, winner: held }, events };
      }
      const turned = turnCoats(battle);
      battle = turned.battle;
      events.push(...turned.events);
      const left = winnerOf(battle);
      if (left) {
        events.push(...overBy(battle, left));
        return { ok: true, battle: { ...battle, winner: left }, events };
      }
      // Before points are counted: whoever is gone holds nothing
      for (const happens of [
        burnDown,
        fallStones,
        shine,
        turnGround,
        growGround,
        driftRafts,
        blowSpouts,
        blow,
        rollIn,
        digest,
      ]) {
        const done = happens(rules, battle);
        if (done.events.length === 0) continue;
        const cracked = settle(rules, battle, done.battle);
        battle = cracked.battle;
        events.push(...done.events, ...cracked.events);
        const last = winnerOf(battle);
        // Whoever has beaten a wave is not done with the others
        if (last && !(last === "attacker" && battle.waves?.coming.length)) {
          events.push(...overBy(battle, last));
          return { ok: true, battle: { ...battle, winner: last }, events };
        }
      }
      const counted = countPoint(battle);
      battle = counted.battle;
      events.push(...counted.events);
      if (counted.winner) {
        events.push({ type: "battleEnded", winner: counted.winner });
        return { ok: true, battle: { ...battle, winner: counted.winner }, events };
      }
      const late = nextWave(rules, battle, true);
      if (late) {
        battle = late.battle;
        events.push(...late.events);
      }
      const riders = callReserves(rules, battle, true);
      battle = riders.battle;
      events.push(...riders.events);
      const closed = closeRing(rules, battle);
      battle = closed.battle;
      events.push(...closed.events);
      const ended = endBarriers(battle);
      battle = ended.battle;
      const crumbled = endWalls(battle);
      battle = crumbled.battle;
      const out = endFires(battle);
      const lifted = endShades(out.battle);
      battle = lifted.battle;
      events.push(...ended.events, ...crumbled.events, ...out.events, ...lifted.events);
      [next] = turnQueue(rules, battle).current;
    }
    if (!next) throw new Error("Nobody is left to act");
    const fell = omenFalls(rules, battle, next.id);
    if (fell.events.length > 0) {
      const cracked = settle(rules, battle, fell.battle);
      battle = cracked.battle;
      events.push(...fell.events, ...cracked.events);
      // It can decide the battle, or set something off that takes the squad itself along
      continue;
    }
    const begun = startTurn(rules, battle, next.id);
    const stung = next.waited ? { battle: begun.battle, events: [] } : sting(begun.battle, next.id);
    const started = { battle: stung.battle, events: [...begun.events, ...stung.events] };
    // Poison can do it as well. It spares the squad whose turn begins, because only that one was poisoned now
    const erupted = settle(rules, battle, started.battle);
    battle = erupted.battle;
    events.push(...started.events, ...erupted.events);
    if (!findSquad(battle, next.id)?.health) continue;
    const idle = loseTurn(battle, next);
    if (!idle) return { ok: true, battle, events };
    // As at the end of any other turn
    const rest = endOnGround(rules, idle.battle, next.id);
    const gone = settle(rules, battle, rest.battle);
    battle = gone.battle;
    events.push(...idle.events, ...rest.events, ...gone.events);
  }
}

/** What follows from everything that has moved or hurt somebody since `start`. */
function settle(rules: Rules, start: BattleState, now: BattleState) {
  const bitten = bite(rules, now);
  const broken = breakGround(rules, start, bitten.battle);
  const faded = fadeCalled(broken.battle);
  const chased = swarmOn(rules, faded.battle);
  const out = surface(rules, chased.battle);
  const left = putDown(rules, start, out.battle);
  return {
    battle: left.battle,
    events: [
      ...bitten.events,
      ...broken.events,
      ...faded.events,
      ...chased.events,
      ...out.events,
      ...left.events,
    ],
  };
}

/** Also says why, if there is still somebody left on both sides. */
const overBy = (battle: BattleState, winner: Side): BattleEvent[] => [
  ...(battle.task && taskWinner(battle) === winner
    ? [{ type: "taskDone", side: winner, kind: battle.task.kind } as const]
    : []),
  { type: "battleEnded", winner },
];

function winnerOf(battle: BattleState): Side | null {
  const done = taskWinner(battle);
  if (done) return done;
  const { captains } = battle;
  const counts = ({ id, side }: Squad) => !captains || captains.ids[side] === id;
  const stands = (side: Side) =>
    // Whoever is still to come goes on fighting
    awaits(battle, side) ||
    battle.squads.some((squad) => squad.side === side && isStanding(squad) && counts(squad));
  const [attacker, defender] = [stands("attacker"), stands("defender")];
  // A chain of blasts can take the last ones of both sides: then it is the victory of whoever set it off
  if (!attacker && !defender && battle.waves?.coming.length) return "defender";
  if (!attacker && !defender) return findSquad(battle, battle.active)?.side ?? "attacker";
  if (!defender) return "attacker";
  return attacker ? null : "defender";
}
