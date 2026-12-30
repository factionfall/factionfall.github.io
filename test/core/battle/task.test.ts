// Battles with a task: somebody has to arrive, or a side has to hold out (GAME_DESIGN §6). Hangar of `mini`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseBattleCommand } from "../../../src/ai/battle/choose.ts";
import { givesUp } from "../../../src/ai/battle/giveUp.ts";
import { SKILLS } from "../../../src/ai/battle/skill.ts";
import { applyBattle } from "../../../src/core/battle/apply.ts";
import { putDown, standsAt } from "../../../src/core/battle/fetch.ts";
import { battleGame } from "../../../src/core/battle/fromStory.ts";
import { blowsLeft } from "../../../src/core/battle/hew.ts";
import type { BattleState, Side, Task } from "../../../src/core/battle/state.ts";
import { isBearer, isVital } from "../../../src/core/battle/task.ts";
import { distance, fromOffset, hexKey } from "../../../src/core/hex.ts";
import { seedRng } from "../../../src/core/rng.ts";
import type { GameState } from "../../../src/core/state.ts";
import { at, battleOf, play, rules } from "../../fixtures/battle.ts";

const end = (squad: string) => ({ type: "endTurn", squad }) as const;
const right = [0, 2, 4].map((row) => hexKey(fromOffset(4, row)));
const escort = (squad = "a1"): Task => ({ kind: "escort", side: "attacker", squad, to: right });
const hold = (side: Side, rounds: number): Task => ({ kind: "hold", side, rounds });

function withTask(state: GameState, task: Task, change: Partial<BattleState> = {}): GameState {
  assert.ok(state.battle);
  return { ...state, battle: { ...state.battle, task, ...change } };
}

test("whoever is escorted wins the battle by arriving, whoever still stands", () => {
  const state = withTask(battleOf([at("welder", 3, 2)], [at("slinger", 0, 0)]), escort(), { active: "a1" });
  const { battle, events } = play(state, { type: "moveSquad", squad: "a1", to: fromOffset(4, 2) });
  assert.equal(battle.winner, "attacker");
  assert.deepEqual(events.slice(-2), [
    { type: "taskDone", side: "attacker", kind: "escort" },
    { type: "battleEnded", winner: "attacker" },
  ]);
});

test("others arrive for nothing", () => {
  const state = withTask(
    battleOf([at("welder", 0, 2), at("welder", 3, 2)], [at("slinger", 0, 0)]),
    escort(),
    {
      active: "a2",
    },
  );
  const { battle } = play(state, { type: "moveSquad", squad: "a2", to: fromOffset(4, 2) });
  assert.equal(battle.winner, null);
});

test("the battle is lost as soon as whoever is escorted falls", () => {
  const start = battleOf([at("slinger", 2, 2), at("welder", 0, 0)], [at("welder", 1, 2)], {
    a1: { health: 1 },
  });
  const state = withTask(start, escort(), { active: "d1" });
  const { battle, events } = play(state, { type: "attack", squad: "d1", target: "a1" });
  assert.equal(battle.winner, "defender");
  assert.deepEqual(events.at(-2), { type: "taskDone", side: "defender", kind: "escort" });
});

test("whoever routs everybody wins as ever", () => {
  const start = battleOf([at("slinger", 0, 0), at("welder", 1, 2)], [at("slinger", 2, 2)], {
    d1: { health: 1 },
  });
  const state = withTask(start, escort(), { active: "a2" });
  const { battle, events } = play(state, { type: "attack", squad: "a2", target: "d1" });
  assert.equal(battle.winner, "attacker");
  assert.ok(!events.some(({ type }) => type === "taskDone"));
});

test("holding out wins once the rounds are over, not before", () => {
  const state = withTask(battleOf([at("welder", 0, 0)], [at("welder", 4, 4)]), hold("defender", 2));
  const first = play(state, end("a1"), end("d1"));
  assert.equal(first.battle.winner, null);
  const second = play(first.state, end("a1"), end("d1"));
  assert.equal(second.battle.winner, "defender");
  assert.deepEqual(second.events.slice(-3), [
    { type: "roundStarted", round: 3 },
    { type: "taskDone", side: "defender", kind: "hold" },
    { type: "battleEnded", winner: "defender" },
  ]);
});

test("a battle of a story has its task: the guest is the last of a side", () => {
  const [def] = rules.battles;
  assert.ok(def);
  const start = (task?: object) =>
    battleGame(rules, { ...def, ...(task && { task }) } as typeof def, {
      ...{ controllers: {}, difficulty: "easy" },
      seed: 1,
    }).battle;
  assert.equal(start()?.task, null);
  assert.deepEqual(start({ kind: "hold", side: "attacker", rounds: 6 })?.task, hold("attacker", 6));
  const battle = start({ kind: "escort", side: "attacker", to: [{ column: 4, row: 2 }] });
  assert.ok(battle);
  const guests = battle.squads.filter((squad) => isVital(battle, squad));
  assert.deepEqual(
    guests.map(({ id }) => id),
    [`a${def.attacker.squads.length}`],
  );
});

test("the AI gives up neither an escort nor what only needs time", () => {
  const lost = battleOf([at("slinger", 0, 0)], [at("welder", 4, 4), at("welder", 4, 2), at("welder", 4, 0)], {
    a1: { health: 2 },
  }).battle;
  assert.ok(lost);
  const mine: BattleState = { ...lost, active: "a1", round: 5 };
  assert.equal(givesUp(rules, mine), true);
  assert.equal(givesUp(rules, { ...mine, task: escort() }), false);
  assert.equal(givesUp(rules, { ...mine, task: hold("attacker", 8) }), false);
  // Time is on the side of the others
  assert.equal(givesUp(rules, { ...mine, task: hold("defender", 8) }), true);
});

/** Plays on until the battle is over or so many rounds have passed. */
function played(state: GameState, rounds: number): BattleState {
  assert.ok(state.battle);
  let battle = state.battle;
  for (let turn = 0; !battle.winner && battle.round <= rounds; turn++) {
    const command = chooseBattleCommand(rules, battle, SKILLS.normal, seedRng(turn, "task"));
    const result = applyBattle(rules, battle, command);
    assert.ok(result.ok);
    battle = result.battle;
  }
  return battle;
}

test("the AI brings whoever is escorted to where they have to go", () => {
  const far = battleOf([at("welder", 1, 4), at("welder", 0, 2)], [at("welder", 2, 0), at("welder", 1, 0)]);
  const battle = played(withTask(far, escort("a2")), 6);
  assert.equal(battle.winner, "attacker");
  const guest = battle.squads.find(({ id }) => id === "a2");
  assert.ok(guest && right.includes(hexKey(guest.hex)), "arrives instead of routing them");
});

test("the AI comes sooner when the others win by waiting", () => {
  const apart = battleOf([at("welder", 0, 0)], [at("welder", 4, 4)]);
  const battle = played(withTask(apart, hold("defender", 8)), 3);
  const [mine, theirs] = battle.squads;
  assert.ok(mine && theirs && mine.health + theirs.health < 40, "a blow has fallen within three rounds");
});

const hatch = fromOffset(4, 2);
const raze = (side: Side = "attacker"): Task => ({ kind: "raze", side, at: [hexKey(hatch)] });
const gated = (state: GameState, change: Partial<BattleState> = {}) =>
  withTask(state, raze(), { obstacles: { [hexKey(hatch)]: "grille" }, ...change });

test("a gate takes one blow after the other, only from beside it, and then the battle is won", () => {
  const state = gated(battleOf([at("welder", 3, 2)], [at("welder", 0, 0)]), { active: "a1" });
  const blow = { type: "hitObstacle", squad: "a1", target: hatch } as const;
  const first = play(state, blow, end("d1"));
  assert.equal(first.battle.winner, null);
  assert.equal(first.battle.obstacles[hexKey(hatch)], "grille-bent");
  assert.equal(blowsLeft(rules, "grille"), 2);
  const second = play(first.state, blow);
  assert.equal(second.battle.winner, "attacker");
  assert.deepEqual(second.events, [
    { type: "obstacleStruck", squad: "a1", obstacle: "grille-bent", hex: hatch, leaves: null },
    { type: "obstacleBroken", obstacle: "grille-bent", hex: hatch },
    { type: "taskDone", side: "attacker", kind: "raze" },
    { type: "battleEnded", winner: "attacker" },
  ]);
  const far = gated(battleOf([at("slinger", 2, 2)], [at("welder", 0, 0)]), { active: "a1" });
  const refused = applyBattle(rules, far.battle ?? assert.fail(), blow);
  assert.ok(!refused.ok && refused.reason === "outOfRange");
});

test("a blast breaks a gate at once, whoever has set it off", () => {
  const start = battleOf([at("welder", 0, 0)], [at("slinger", 0, 2)]);
  const drum = fromOffset(3, 2);
  const obstacles = { [hexKey(hatch)]: "grille", [hexKey(drum)]: "drum" };
  const state = gated(start, { active: "d1", obstacles });
  const { battle } = play(state, { type: "hitObstacle", squad: "d1", target: drum });
  assert.equal(battle.winner, "attacker");
});

test("the AI goes for the gate instead of routing everybody first", () => {
  const start = battleOf([at("welder", 1, 2), at("welder", 0, 4)], [at("welder", 2, 0), at("welder", 1, 0)]);
  const battle = played(gated(start), 6);
  assert.equal(battle.winner, "attacker");
  assert.equal(battle.obstacles[hexKey(hatch)], undefined);
});

test("a battle of a story knows where its gate stands", () => {
  const [def] = rules.battles;
  assert.ok(def);
  const task = { kind: "raze", side: "attacker", at: [{ column: 4, row: 2 }] } as const;
  const options = { controllers: {}, difficulty: "easy", seed: 1 } as const;
  // Nothing stands there on this map, which the checks of a pack would refuse
  assert.deepEqual(battleGame(rules, { ...def, task }, options).battle?.task, raze());
});

const pole = fromOffset(2, 2);
const left = [0, 2, 4].map((row) => hexKey(fromOffset(0, row)));
const fetching = (bearer: string | null = null): Task => ({
  ...{ kind: "fetch", side: "attacker", thing: "pennant", to: left },
  bearer,
});
const withPole = { obstacles: { [hexKey(pole)]: "pennant" } };
const take = (squad: string, target = pole) => ({ type: "hitObstacle", squad, target }) as const;

test("a banner is taken up from beside it, and brought to where it belongs it wins the battle", () => {
  const start = battleOf([at("welder", 1, 2)], [at("slinger", 4, 0)]);
  const state = withTask(start, fetching(), { ...withPole, active: "a1" });
  const taken = play(state, take("a1"), end("d1"));
  assert.equal(taken.battle.winner, null);
  assert.deepEqual(taken.battle.obstacles, {});
  assert.ok(isBearer(taken.battle, { id: "a1" }));
  // The slinger is quicker in the next round
  const home = { type: "moveSquad", squad: "a1", to: fromOffset(0, 2) } as const;
  const { battle, events } = play(taken.state, ...(taken.battle.active === "a1" ? [] : [end("d1")]), home);
  assert.equal(battle.winner, "attacker");
  assert.deepEqual(events.at(-2), { type: "taskDone", side: "attacker", kind: "fetch" });
});

test("only the side whose task it is can take it up, and nobody wins without it", () => {
  const start = battleOf([at("welder", 1, 4)], [at("welder", 1, 2)]);
  const state = withTask(start, fetching(), { ...withPole, active: "d1" });
  const refused = applyBattle(rules, state.battle ?? assert.fail(), take("d1"));
  assert.ok(!refused.ok && refused.reason === "noEffect");
  const mine = withTask(start, fetching(), { ...withPole, active: "a1" });
  assert.equal(play(mine, { type: "moveSquad", squad: "a1", to: fromOffset(0, 4) }).battle.winner, null);
});

test("where its bearer falls it stands again, for the next one", () => {
  const start = battleOf([at("slinger", 2, 2), at("welder", 3, 2)], [at("welder", 1, 2)], {
    a1: { health: 1 },
  });
  const state = withTask(start, fetching("a1"), { active: "d1" });
  const fallen = play(state, { type: "attack", squad: "d1", target: "a1" });
  assert.equal(fallen.battle.winner, null);
  assert.deepEqual(fallen.battle.obstacles, withPole.obstacles);
  assert.deepEqual(
    fallen.events.filter(({ type }) => type === "burdenLeft"),
    [{ type: "burdenLeft", obstacle: "pennant", hex: pole }],
  );
  assert.ok(isBearer(play(fallen.state, take("a2")).battle, { id: "a2" }));
});

test("over a chasm it is not lost: it stands beside it, and never where somebody is", () => {
  const start = battleOf([at("welder", 2, 2), at("welder", 4, 4)], [at("welder", 1, 2)], {
    a1: { health: 0 },
  });
  const board = start.battle?.board ?? assert.fail();
  const field = board[hexKey(pole)] ?? assert.fail();
  const battle: BattleState = {
    ...(withTask(start, fetching("a1")).battle ?? assert.fail()),
    board: { ...board, [hexKey(pole)]: { ...field, terrain: "shaft" } },
  };
  const after = putDown(rules, battle, battle);
  const hex = standsAt(after.battle, after.battle.obstacles, "pennant") ?? assert.fail();
  assert.equal(distance(hex, pole), 1);
  assert.notDeepEqual(hex, fromOffset(1, 2));
  assert.deepEqual(putDown(rules, after.battle, after.battle).events, []);
});

test("the AI fetches the banner instead of routing everybody first", () => {
  const start = battleOf([at("welder", 0, 2), at("welder", 0, 4)], [at("welder", 4, 0), at("welder", 4, 4)]);
  const battle = played(
    withTask(start, fetching(), { obstacles: { [hexKey(fromOffset(3, 2))]: "pennant" } }),
    7,
  );
  assert.equal(battle.winner, "attacker");
  assert.ok(battle.squads.filter(({ side, health }) => side === "defender" && health > 0).length > 0);
});
