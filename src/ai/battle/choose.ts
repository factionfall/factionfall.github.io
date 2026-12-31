// The battle AI (ARCHITECTURE §6): rates every combination of move and action, then looks at the strongest reply to
// the best of them. The same battle with the same random numbers always gives the same command.
import { applyBattle, legalBattleCommands } from "../../core/battle/apply.ts";
import { type BattleState, findSquad, isStanding, type Side } from "../../core/battle/state.ts";
import type { BattleCommand } from "../../core/commands.ts";
import { distance, hexKey, sameHex } from "../../core/hex.ts";
import { createRng, type Rng, type RngState } from "../../core/rng.ts";
import { obstacleDef, type Rules, unitDef } from "../../core/rules.ts";
import { boonNow } from "./boon.ts";
import { distancesOf } from "./distances.ts";
import { hasTime, isPressed } from "./errand.ts";
import { ordersNow } from "./order.ts";
import { rate } from "./rate.ts";
import type { Skill } from "./skill.ts";
import { trainingNow } from "./training.ts";

/** A whole turn: `first` is the move, or the action if the squad stays. */
type Plan = {
  readonly first: BattleCommand;
  readonly battle: BattleState;
  readonly rating: number;
  /** For what is gone afterwards for both sides, and so is seen in no rating. Below 0: what comes only after that. */
  readonly price: number;
};

/** A lever works only once: four points of health are worth waiting for, a slightly better place is not. */
const LEVER = 40;
/**
 * A glass that is turned to and fro all the time helps nobody and is hard to follow. With this price it is turned a third as often,
 * and whoever pays it won 53 % of 394 battles against one that does not.
 */
const GLASS = 30;
/** Until this round an attack has to pay off. Afterwards it is worth this much more in itself, from round to round. */
const PATIENT_ROUNDS = 6;
const IMPATIENCE = 12;
/**
 * Fear and darkness: whoever has run away or stands in the dark loses more of the turns after the next one than any rating here
 * sees. Without it the AI hardly ever used them. With it, it does every other battle, and wins as often as before.
 */
const BEYOND = 60;
/**
 * How much worse than now a defeat may look at most, divided by the rounds since then. As much better looks a victory
 * that is supposed to come from waiting.
 */
const FEAR = 2000;

/** What the active squad should do next. After a move, ask again for its action. */
export function chooseBattleCommand(
  rules: Rules,
  now: BattleState,
  { budget, mistakes, ahead = 1 }: Skill,
  random: RngState,
): BattleCommand {
  const boon = boonNow(rules, now);
  if (boon) return boon;
  const training = trainingNow(rules, now);
  if (training) return training;
  if (ordersNow(rules, now)) return { type: "giveOrder", squad: now.active };
  // Whoever is still to come does not count: to beat those who are here is always right, and to place a wave in every
  // branch of the search would take seconds
  const battle: BattleState = now.waves || now.trainings ? { ...now, waves: null, trainings: null } : now;
  const distances = distancesOf(rules, battle.board);
  let rated = 0;

  const plansOf = (before: BattleState): Plan[] => {
    const side = activeSide(before);
    const plans: Plan[] = [];
    const add = (first: BattleCommand, from: BattleState, action: BattleCommand) => {
      const after = applied(rules, from, action);
      rated++;
      const price = priceOf(rules, from, action) - (scaresOrDarkens(rules, from, action) ? BEYOND : 0);
      plans.push({ first, battle: after, rating: rate(rules, distances, after, side) - price, price });
    };
    for (const first of legalBattleCommands(rules, before)) {
      // Questions of their own, see giveUp.ts and order.ts
      if (first.type === "retreat" || first.type === "giveOrder") continue;
      if (first.type !== "moveSquad") {
        if (!isIdlePlace(rules, before, first)) add(first, before, first);
        continue;
      }
      const moved = applied(rules, before, first);
      // Routed by a trap on the way: there is no action to look for
      if (moved.winner || moved.active !== before.active) {
        rated++;
        plans.push({ first, battle: moved, rating: rate(rules, distances, moved, side), price: 0 });
        continue;
      }
      for (const action of legalBattleCommands(rules, moved))
        if (action.type !== "giveOrder" && !isIdlePlace(rules, moved, action)) add(first, moved, action);
    }
    return plans;
  };

  /** After the next turns of the enemy, own squads in between included. Everyone plays what looks best at once. */
  const afterReply = (start: BattleState, side: Side): number => {
    let then = start;
    for (let left = ahead; left > 0 && !then.winner; ) {
      if (activeSide(then) !== side) left--;
      then = best(plansOf(then)).battle;
    }
    return rate(rules, distances, then, side);
  };

  const side = activeSide(battle);
  // The search expects the enemy to come and to attack, and then waiting is often better: the counterattack is free.
  // Whoever meets an enemy that only defends itself would wait forever
  const late = hasTime(battle, battle.active, side)
    ? 0
    : Math.max(0, battle.round - (isPressed(battle, side) ? 0 : PATIENT_ROUNDS));
  const enough = toughness(battle, side);
  const { active } = battle;
  const far = distances.wayOf(battle, active);
  const current = rate(rules, distances, battle, side);
  const span = Math.floor(FEAR / Math.max(1, late));
  const urged = (rating: number, { battle: after }: Plan) => {
    if (late === 0) return rating;
    const hoped = Math.max(current - span, rating);
    if (toughness(after, side) < enough) return hoped + late * IMPATIENCE;
    const closer = Math.max(0, far - distances.wayOf(after, active));
    return Math.min(current + span, hoped) + Math.floor((late * IMPATIENCE * closer) / (far + 1));
  };
  const plans = plansOf(battle)
    .map((plan) => ({ ...plan, rating: urged(plan.rating, plan) }))
    .sort((a, b) => b.rating - a.rating);
  const rng = createRng(random);
  if (rng.int(100) < mistakes) return mistake(plans, rng).first;
  let choice = best(plans);
  let highest = Number.NEGATIVE_INFINITY;
  // Only plans with a reply are compared with each other: without one, every plan looks better than it is
  for (const plan of plans) {
    const rating = urged(afterReply(plan.battle, side) - plan.price, plan);
    if (rating > highest) {
      highest = rating;
      choice = plan;
    }
    if (rated >= budget) break;
  }
  return choice.first;
}

/** One of the better half: a missed chance, as people miss them, and not nonsense. */
function mistake(plans: readonly Plan[], rng: Rng): Plan {
  return rng.pick(plans.slice(0, Math.ceil(plans.length / 2)));
}

/** The first of the best, so the order of the legal commands decides between equals. */
function best(plans: readonly Plan[]): Plan {
  const [first, ...others] = plans;
  if (!first) throw new Error("Nothing can be done in this battle");
  return others.reduce((top, plan) => (plan.rating > top.rating ? plan : top), first);
}

/** What the enemies of a side can still take. */
function toughness({ squads }: BattleState, side: Side): number {
  return squads
    .filter((squad) => squad.side !== side && isStanding(squad))
    .reduce((sum, { health, shield }) => sum + health + shield, 0);
}

/** What a lever or a glass costs. */
function priceOf(rules: Rules, { obstacles }: BattleState, command: BattleCommand): number {
  const obstacle = command.type === "hitObstacle" ? obstacles[hexKey(command.target)] : undefined;
  if (obstacle === undefined) return 0;
  const { lever, sands } = obstacleDef(rules, obstacle);
  return lever ? LEVER : sands ? GLASS : 0;
}

function scaresOrDarkens(rules: Rules, { active, squads }: BattleState, command: BattleCommand): boolean {
  if (command.type !== "useAbility") return false;
  const squad = squads.find(({ id }) => id === active);
  const use = squad && unitDef(rules, squad.unit).abilities?.[command.ability]?.use;
  return use === "scare" || use === "darken";
}

/**
 * A wall that is not right in front of an enemy, or darkness that nobody who shoots stands in the middle of. There are too many
 * places for them, and they would use up the whole budget.
 */
function isIdlePlace(rules: Rules, { active, squads }: BattleState, command: BattleCommand): boolean {
  if (command.type !== "useAbility") return false;
  const squad = squads.find(({ id }) => id === active);
  const use = squad && unitDef(rules, squad.unit).abilities?.[command.ability]?.use;
  if (!squad || (use !== "raise" && use !== "darken")) return false;
  if (use === "darken")
    return !squads.some(
      (other) =>
        other.side !== squad.side &&
        isStanding(other) &&
        unitDef(rules, other.unit).range > 1 &&
        sameHex(other.hex, command.target),
    );
  return squads.every(
    (other) => other.side === squad.side || !isStanding(other) || distance(other.hex, command.target) > 1,
  );
}

function activeSide(battle: BattleState): Side {
  const squad = findSquad(battle, battle.active);
  if (!squad) throw new Error(`Unknown squad "${battle.active}"`);
  return squad.side;
}

function applied(rules: Rules, battle: BattleState, command: BattleCommand): BattleState {
  const result = applyBattle(rules, battle, command);
  if (!result.ok) throw new Error(`A legal command was refused: ${result.reason} ${JSON.stringify(command)}`);
  return result.battle;
}
