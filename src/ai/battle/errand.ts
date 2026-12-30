// What the task of a battle means for the AI (GAME_DESIGN §6): how far somebody who is escorted still has to go, and who has time.

import { standsAt } from "../../core/battle/fetch.ts";
import { blowsLeft } from "../../core/battle/hew.ts";
import {
  type BattleState,
  findSquad,
  isStanding,
  type Side,
  type Squad,
  type Task,
} from "../../core/battle/state.ts";
import { isBearer, isEscorted } from "../../core/battle/task.ts";
import { type HexKey, hexFrom, hexKey, neighbours } from "../../core/hex.ts";
import type { Rules } from "../../core/rules.ts";
import type { Distances } from "./distances.ts";

/** One movement point of the way of whoever is escorted. More than a wound, or they would never leave the others. */
const STEP = 40;
/** All enemies who can get to them together would rout them before their next turn. The search only looks at the first reply. */
const SURROUNDED = 600;
/** The way of a banner and the danger on it: more of a hurry than an escort, because somebody else can take it up again. */
const FETCH = 80;
const CAUGHT = 120;
/** To have it, instead of standing beside it. As much as a good blow, or nobody would bend down for it. */
const TAKE = 250;
/** One blow at the gate. More than a usual one at an enemy, or nobody would ever turn away from them. */
const BLOW = 160;
/** One movement point of each squad on its way to the gate. */
const TOWARDS = 6;

/** What is left of the way and who lies in wait on it, against the side that has to go it. 0 without such a task. */
export function errand(rules: Rules, distances: Distances, battle: BattleState, side: Side): number {
  const { task } = battle;
  if (task?.kind === "raze") return raze(rules, distances, battle, task) * (side === task.side ? -1 : 1);
  if (task?.kind === "fetch") return fetching(distances, battle, task) * (side === task.side ? -1 : 1);
  if (task?.kind !== "escort") return 0;
  const guest = findSquad(battle, task.squad);
  if (!guest || !isStanding(guest)) return 0;
  const way = distances.walk(battle, guest.side)(guest.unit);
  const from = distances.numberOf(guest.hex);
  const left = Math.min(...arrivals(battle, task.to).map((hex) => way(from, distances.numberOf(hex))));
  const against = STEP * left + Math.floor((SURROUNDED * danger(distances, battle, guest)) / 100);
  return side === task.side ? -against : against;
}

/** The rest of the way with the banner, or to it and back for whoever would be the quickest. */
function fetching(
  distances: Distances,
  battle: BattleState,
  { side, thing, to, bearer }: Extract<Task, { kind: "fetch" }>,
): number {
  const goals = arrivals(battle, to).map(distances.numberOf);
  // Asked for once: to find out what is in the way costs more than all the ways together
  const walk = distances.walk(battle, side);
  const home = (unit: string, from: number) => {
    const way = walk(unit);
    return Math.min(...goals.map((goal) => way(from, goal)));
  };
  const squad = bearer === null ? undefined : findSquad(battle, bearer);
  if (squad && isStanding(squad))
    return (
      FETCH * home(squad.unit, distances.numberOf(squad.hex)) +
      Math.floor((CAUGHT * danger(distances, battle, squad)) / 100)
    );
  const at = standsAt(battle, battle.obstacles, thing);
  if (!at) return 0;
  const beside = neighbours(at)
    .filter((hex) => battle.board[hexKey(hex)])
    .map(distances.numberOf);
  const ways = battle.squads
    .filter((one) => one.side === side && isStanding(one))
    .flatMap(({ unit, hex }) => {
      const way = walk(unit);
      return beside.map((place) => way(distances.numberOf(hex), place) + home(unit, place));
    });
  return ways.length > 0 ? TAKE + FETCH * Math.min(...ways) : 0;
}

/** What the gate that is closest to falling still asks for: blows, and the way of everybody who could strike them. */
function raze(
  rules: Rules,
  distances: Distances,
  battle: BattleState,
  { side, at }: Extract<Task, { kind: "raze" }>,
): number {
  const own = battle.squads.filter((squad) => squad.side === side && isStanding(squad));
  const walk = distances.walk(battle, side);
  const left = at.map((key) => {
    const beside = neighbours(battle.board[key]?.hex ?? hexFrom(key)).filter(
      (hex) => battle.board[hexKey(hex)],
    );
    const ways = own.map(({ unit, hex }) => {
      const way = walk(unit);
      return Math.min(...beside.map((to) => way(distances.numberOf(hex), distances.numberOf(to))));
    });
    const blows = Math.max(1, blowsLeft(rules, battle.obstacles[key] ?? ""));
    return BLOW * blows + TOWARDS * ways.reduce((sum, way) => sum + way, 0);
  });
  return Math.min(...left);
}

/** Percent of what the guest can still take that everybody who gets there with one turn would do. */
function danger(distances: Distances, battle: BattleState, guest: Squad): number {
  const { armour } = distances.profile(guest.unit);
  const at = distances.numberOf(guest.hex);
  let harm = 0;
  for (const squad of battle.squads) {
    if (squad.side === guest.side || !isStanding(squad)) continue;
    const { attack, speed } = distances.profile(squad.unit);
    const way = distances.on(battle, squad.side)(squad.unit)(distances.numberOf(squad.hex), at);
    if (way <= speed) harm += Math.max(1, attack - armour);
  }
  return Math.min(100, Math.floor((100 * harm) / (guest.health + guest.shield)));
}

const arrivals = ({ board }: BattleState, to: readonly HexKey[]) =>
  to.flatMap((key) => board[key]?.hex ?? []);

/** Whoever only has to hold out does not need to go and look for anybody, nor does whoever is escorted. */
export function hasTime(battle: BattleState, id: string, side: Side): boolean {
  const { task } = battle;
  return (
    isEscorted(battle, { id }) || isBearer(battle, { id }) || (task?.kind === "hold" && task.side === side)
  );
}

/** Their time runs out: the others win by waiting. */
export const isPressed = ({ task }: BattleState, side: Side): boolean =>
  task?.kind === "hold" && task.side !== side;
