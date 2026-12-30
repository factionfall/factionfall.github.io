// Geysers (GAME_DESIGN §6). The vents of `mini` are still for one round and blow after the next, to the right.
import assert from "node:assert/strict";
import { test } from "node:test";
import { spoutingAt } from "../../../src/core/battle/spout.ts";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, raised, rules } from "../../fixtures/battle.ts";

const plant = (row: string): Ground => ({
  rules,
  board: readMap({
    id: "plant",
    legend: { d: "deck", v: "vent", h: "vent-hot", s: "shaft", w: "wires", b: "bulkhead" },
    rows: ["d0 d0 d0 d0 d0 d0 d0 d0 d0", "d0 d0 d0 d0 d0 d0 d0 d0 d0", row, "d0 d0 d0 d0 d0 d0 d0 d0 d0"],
  }),
  attacker: "amber",
  defender: "violet",
});
const key = (column: number) => hexKey(fromOffset(column, 2));
const start = (row: string, ...foes: ReturnType<typeof at>[]) =>
  battleOf([at("welder", 0, 0)], [at("welder", 8, 0), ...foes], {}, plant(row));
const placeOf = (battle: BattleState, id = "d2") => hexKey(findSquad(battle, id)?.hex ?? fromOffset(0, 0));

/** Everybody only passes their turn on. What the display makes of the events has to be what has happened. */
function wait(state: GameState, rounds: number): { battle: BattleState; blows: number } {
  let now = state;
  let blows = 0;
  while ((now.battle?.round ?? 99) <= rounds) {
    assert.ok(now.battle);
    const { state: next, battle, events } = play(now, { type: "endTurn", squad: now.battle.active });
    const seen = ({ squads, board, obstacles }: BattleState) => [
      squads.map(({ hex, health }) => [hexKey(hex), health]),
      ...[board, obstacles],
    ];
    assert.deepEqual(seen(events.reduce(afterEvent, now.battle)), seen(battle));
    blows += events.filter((event) => event.type === "spoutsBlew" && event.moves.length > 0).length;
    now = next;
  }
  assert.ok(now.battle);
  return { battle: now.battle, blows };
}

test("it is still for a round, boils for one, and then throws whoever stands there onto the next hex", () => {
  const state = start("d0 d0 d0 v0 d0 d0 d0 d0 d0", at("welder", 3, 2));
  const first = wait(state, 1);
  assert.equal(first.blows, 0);
  assert.equal(first.battle.board[key(3)]?.terrain, "vent-hot");
  assert.deepEqual(spoutingAt(rules, first.battle).map(hexKey), [key(3)]);
  const second = wait(state, 2);
  assert.equal(second.blows, 1);
  assert.equal(placeOf(second.battle), key(4));
  assert.equal(findSquad(second.battle, "d2")?.health, 20);
  assert.equal(second.battle.board[key(3)]?.terrain, "vent");
});

test("up a cliff it goes as well, and down one it hurts", () => {
  const row = "d0 d0 d0 h0 d0 d0 d0 d0 d0";
  const up = wait(raised(start(row, at("welder", 3, 2)), 4, 2, 3), 1).battle;
  assert.equal(placeOf(up), key(4));
  assert.equal(findSquad(up, "d2")?.health, 20);
  const down = wait(raised(start(row, at("welder", 3, 2)), 3, 2, 2), 1).battle;
  assert.equal(placeOf(down), key(4));
  assert.equal(findSquad(down, "d2")?.health, 14);
});

test("over a chasm they are lost, and other ground does what it does", () => {
  assert.equal(
    findSquad(wait(start("d0 d0 d0 h0 s0 d0 d0 d0 d0", at("welder", 3, 2)), 1).battle, "d2")?.health,
    0,
  );
  assert.equal(
    findSquad(wait(start("d0 d0 d0 h0 w0 d0 d0 d0 d0", at("welder", 3, 2)), 1).battle, "d2")?.health,
    16,
  );
});

test("whoever has no room stays, and so does whoever cannot be shoved", () => {
  const heavy = wait(start("d0 d0 d0 h0 s0 d0 d0 d0 d0", at("hulk", 3, 2)), 1);
  assert.equal(placeOf(heavy.battle), key(3));
  const walled = wait(start("d0 d0 d0 h0 b0 d0 d0 d0 d0", at("welder", 3, 2)), 1);
  assert.equal(walled.blows, 0);
  assert.equal(placeOf(walled.battle), key(3));
  const taken = wait(start("d0 d0 d0 h0 d0 d0 d0 d0 d0", at("welder", 3, 2), at("welder", 4, 2)), 1);
  assert.equal(placeOf(taken.battle), key(3));
});

test("two in a row fly together, whoever is asked first", () => {
  const row = "d0 d0 d0 h0 h0 d0 d0 d0 d0";
  for (const [one, other] of [
    [3, 4],
    [4, 3],
  ] as const) {
    const { battle } = wait(start(row, at("welder", one, 2), at("welder", other, 2)), 1);
    assert.equal(placeOf(battle, "d2"), key(one + 1));
    assert.equal(placeOf(battle, "d3"), key(other + 1));
  }
});
