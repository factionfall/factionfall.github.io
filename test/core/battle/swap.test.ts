// Trading stones and bombs with a fuse (GAME_DESIGN §6), on the deck of `mini`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseBattleCommand } from "../../../src/ai/battle/choose.ts";
import { SKILLS } from "../../../src/ai/battle/skill.ts";
import { legalBattleCommands } from "../../../src/core/battle/apply.ts";
import { blownUpAt } from "../../../src/core/battle/fuse.ts";
import type { BattleState } from "../../../src/core/battle/state.ts";
import type { BattleEvent, Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import { seedRng } from "../../../src/core/rng.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { beatsOf } from "../../../src/view/beats.ts";
import { at, battleOf, type Ground, play, raised, refusal, rules } from "../../fixtures/battle.ts";

const deck: Ground = {
  rules,
  board: readMap({
    id: "deck",
    legend: { d: "deck" },
    rows: Array.from({ length: 5 }, () => Array(10).fill("d0").join(" ")),
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row: number) => hexKey(fromOffset(column, row));
const touch = (column: number, row: number): Command => ({
  ...{ type: "hitObstacle", squad: "a1" },
  target: fromOffset(column, row),
});

type Placed = Parameters<typeof at>;
function start(
  obstacles: BattleState["obstacles"],
  own: readonly Placed[],
  foes: readonly Placed[],
): GameState {
  const state = battleOf(
    own.map((one) => at(...one)),
    foes.map((one) => at(...one)),
    {},
    deck,
  );
  assert.ok(state.battle);
  return { ...state, battle: { ...state.battle, obstacles, active: "a1" } };
}
const squad = (battle: BattleState, id: string) =>
  battle.squads.find((one) => one.id === id) ?? assert.fail(id);
const types = (events: readonly BattleEvent[]) => events.map(({ type }) => type);
const isForLine = (event: BattleEvent) => event.type === "squadHarmed" || event.type === "obstacleBurst";

/** Everybody passes until the next round has begun. */
function toNextRound(state: GameState): { state: GameState; events: BattleEvent[] } {
  let now = state;
  const events: BattleEvent[] = [];
  while (now.battle && !now.battle.winner && now.battle.round === state.battle?.round) {
    const { active } = now.battle;
    assert.ok(active);
    const after = play(now, { type: "endTurn", squad: active });
    now = after.state;
    events.push(...after.events);
  }
  return { state: now, events };
}

test("two trade places through the stone, the first in line, friend or foe", () => {
  const state = start(
    { [key(3, 2)]: "twin-hook" },
    [["welder", 2, 2]],
    [
      ["slinger", 6, 2],
      ["welder", 7, 2],
    ],
  );
  assert.ok(state.battle);
  const { battle, events } = play(state, touch(3, 2));
  assert.deepEqual(events[0], {
    ...{ type: "squadsSwapped", squad: "a1", target: "d1", obstacle: "twin-hook", hex: fromOffset(3, 2) },
    ...{ from: fromOffset(2, 2), to: fromOffset(6, 2) },
  });
  assert.deepEqual(squad(battle, "a1").hex, fromOffset(6, 2));
  assert.deepEqual(squad(battle, "d1").hex, fromOffset(2, 2));
  assert.deepEqual(squad(battle, "d2").hex, fromOffset(7, 2));
  assert.equal(squad(battle, "d1").health, squad(state.battle, "d1").health);
  assert.equal(battle.obstacles[key(3, 2)], "twin-hook");
  const shown = events.reduce(afterEvent, state.battle);
  assert.deepEqual(squad(shown, "a1").hex, fromOffset(6, 2));
  assert.deepEqual(squad(shown, "d1").hex, fromOffset(2, 2));

  const friend = start(
    { [key(3, 2)]: "twin-hook" },
    [
      ["welder", 2, 2],
      ["slinger", 5, 2],
    ],
    [["welder", 9, 4]],
  );
  assert.deepEqual(squad(play(friend, touch(3, 2)).battle, "a2").hex, fromOffset(2, 2));
});

test("the stone does nothing without anybody in line and in reach, or from afar", () => {
  const stone = { [key(3, 2)]: "twin-hook" };
  const empty = start(stone, [["welder", 2, 2]], [["welder", 8, 4]]);
  assert.equal(refusal(empty, touch(3, 2)), "noEffect");
  // Five hexes behind it
  assert.equal(refusal(start(stone, [["welder", 2, 2]], [["welder", 8, 2]]), touch(3, 2)), "noEffect");
  assert.equal(refusal(start(stone, [["welder", 1, 2]], [["welder", 6, 2]]), touch(3, 2)), "outOfRange");
});

test("whoever defends stays, and nobody is put where they cannot stand", () => {
  const state = start({ [key(3, 2)]: "twin-hook" }, [["welder", 2, 2]], [["welder", 6, 2]]);
  assert.ok(state.battle);
  const squads = state.battle.squads.map((one) => ({ ...one, defending: one.id === "d1" }));
  assert.equal(refusal({ ...state, battle: { ...state.battle, squads } }, touch(3, 2)), "steady");
  // Height does not matter: nobody walks
  assert.deepEqual(squad(play(raised(state, 6, 2, 1), touch(3, 2)).battle, "a1").hex, fromOffset(6, 2));
});

test("a kick lights a bomb and rolls it up to whoever is in its way, without going off", () => {
  const state = start({ [key(3, 2)]: "squib" }, [["welder", 2, 2]], [["welder", 6, 2]]);
  const { battle, events } = play(state, touch(3, 2));
  assert.deepEqual(types(events).slice(0, 2), ["obstacleRolled", "fuseLit"]);
  assert.equal(battle.obstacles[key(5, 2)], "squib-lit");
  assert.equal(squad(battle, "d1").health, 20);
  assert.ok(state.battle);
  assert.equal(events.reduce(afterEvent, state.battle).obstacles[key(5, 2)], "squib-lit");
  assert.ok(blownUpAt(rules, battle).some((hex) => hexKey(hex) === key(6, 2)));
});

test("without room it burns where it stands, and a shot lights it too", () => {
  const close = start({ [key(3, 2)]: "squib" }, [["welder", 2, 2]], [["welder", 4, 2]]);
  assert.equal(play(close, touch(3, 2)).battle.obstacles[key(3, 2)], "squib-lit");
  const far = start({ [key(4, 2)]: "squib" }, [["slinger", 2, 2]], [["welder", 9, 4]]);
  const shot = play(far, touch(4, 2));
  assert.equal(shot.events[0]?.type, "fuseLit");
  assert.equal(shot.battle.obstacles[key(4, 2)], "squib-lit");
  const burning = start({ [key(4, 2)]: "squib-lit" }, [["slinger", 2, 2]], [["welder", 9, 4]]);
  assert.equal(refusal(burning, touch(4, 2)), "noEffect");
  const stuck = start({ [key(3, 2)]: "squib-lit" }, [["welder", 2, 2]], [["welder", 4, 2]]);
  assert.equal(refusal(stuck, touch(3, 2)), "noRoom");
});

test("a burning bomb can be pushed on, and goes off when the round ends", () => {
  const state = start({ [key(3, 2)]: "squib-lit" }, [["welder", 2, 2]], [["welder", 7, 2]]);
  const pushed = play(state, touch(3, 2));
  assert.deepEqual(types(pushed.events)[0], "obstacleRolled");
  assert.equal(pushed.battle.obstacles[key(6, 2)], "squib-lit");
  const { state: next, events } = toNextRound(pushed.state);
  assert.ok(next.battle);
  const blast = events.filter(isForLine);
  assert.deepEqual(types(blast), ["obstacleBurst", "squadHarmed"]);
  assert.ok(blast[0]?.type === "obstacleBurst" && blast[0].squad === null);
  assert.ok(blast[1]?.type === "squadHarmed" && blast[1].squad === "d1" && blast[1].by === "squib-lit");
  assert.ok(types(events).indexOf("roundStarted") < types(events).indexOf("obstacleBurst"));
  assert.equal(next.battle.obstacles[key(6, 2)], undefined);
  assert.ok(squad(next.battle, "d1").health < 20);
  assert.equal(squad(next.battle, "a1").health, 20);
  assert.deepEqual(blownUpAt(rules, next.battle), []);
  // One picture for all of it
  assert.ok(pushed.battle);
  const beats = beatsOf(pushed.battle, events);
  assert.equal(beats.filter((beat) => beat.events.some(isForLine)).length, 1);
});

test("another blast sets it off at once, and whoever fired is to blame", () => {
  const state = start(
    { [key(4, 2)]: "drum", [key(5, 2)]: "squib-lit" },
    [["slinger", 1, 2]],
    [["welder", 7, 2]],
  );
  const { events } = play(state, touch(4, 2));
  const bursts = events.filter((event) => event.type === "obstacleBurst");
  assert.deepEqual(
    bursts.map(({ squad: by, obstacle }) => [by, obstacle]),
    [
      ["a1", "drum"],
      ["a1", "squib-lit"],
    ],
  );
  assert.ok(events.some((event) => event.type === "squadHit" && event.target === "d1"));
});

test("the AI is offered both, plays on with them, and leaves a burning bomb", () => {
  const offered = start({ [key(3, 2)]: "twin-hook" }, [["welder", 2, 2]], [["welder", 6, 2]]);
  assert.ok(offered.battle);
  assert.ok(legalBattleCommands(rules, offered.battle).some(({ type }) => type === "hitObstacle"));

  const peril = start({ [key(3, 1)]: "squib-lit" }, [["slinger", 2, 2]], [["welder", 9, 4]]);
  assert.ok(peril.battle);
  let away = peril;
  while (away.battle?.active && away.battle.round === peril.battle.round) {
    const { battle } = away;
    away = play(
      away,
      battle.active === "a1"
        ? chooseBattleCommand(rules, battle, SKILLS.hardest, seedRng(1, "fuse"))
        : { type: "endTurn", squad: battle.active ?? "" },
    ).state;
  }
  assert.ok(away.battle);
  assert.deepEqual(away.battle.obstacles, {});
  assert.equal(squad(away.battle, "a1").health, 12);

  let state = start(
    { [key(3, 2)]: "twin-hook", [key(4, 3)]: "squib" },
    [["welder", 2, 2]],
    [["slinger", 6, 2]],
  );
  for (let turn = 0; turn < 40 && state.battle && !state.battle.winner; turn++)
    state = play(state, chooseBattleCommand(rules, state.battle, SKILLS.normal, seedRng(turn, "fuse"))).state;
  assert.ok(state.battle?.winner);
});
