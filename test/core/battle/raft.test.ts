// Rafts (GAME_DESIGN §6). The barge of `mini` drifts 2 hexes after each round, over a shaft and back again.
import assert from "node:assert/strict";
import { test } from "node:test";
import { driftOn } from "../../../src/core/battle/raft.ts";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, rules } from "../../fixtures/battle.ts";

const dock = (row: string): Ground => ({
  rules,
  board: readMap({
    id: "dock",
    legend: { d: "deck", b: "barge", r: "barge-back", s: "shaft" },
    rows: ["d0 d0 d0 d0 d0 d0 d0 d0 d0", "d0 d0 d0 d0 d0 d0 d0 d0 d0", row, "d0 d0 d0 d0 d0 d0 d0 d0 d0"],
  }),
  attacker: "amber",
  defender: "violet",
});
const key = (column: number, row = 2) => hexKey(fromOffset(column, row));
const row = ({ board }: Pick<BattleState, "board">) =>
  Array.from({ length: 9 }, (_, column) => board[key(column)]?.terrain[0]).join("");

/** Everybody stays where they are for this many rounds. What the display makes of the events has to be what has happened. */
function wait(state: GameState, rounds: number) {
  assert.ok(state.battle);
  let now = state;
  let drifts = 0;
  while ((now.battle?.round ?? 99) <= rounds) {
    assert.ok(now.battle);
    const command: Command = { type: "endTurn", squad: now.battle.active };
    const { state: next, battle, events } = play(now, command);
    const shown = events.reduce(afterEvent, now.battle);
    const seen = ({ squads, board, obstacles, fires, traps }: BattleState) => [
      squads.map(({ hex, health }) => [hexKey(hex), health]),
      ...[board, obstacles, fires, traps],
    ];
    assert.deepEqual(seen(shown), seen(battle));
    drifts += events.filter(({ type }) => type === "raftsDrifted").length;
    now = next;
  }
  assert.ok(now.battle);
  return { battle: now.battle, drifts };
}
const start = (ground: string, ...foes: ReturnType<typeof at>[]) =>
  battleOf([at("welder", 0, 0)], [at("welder", 8, 0), ...foes], {}, dock(ground));

test("after each round it drifts on, as far as there is room, and then back", () => {
  const ground = "d0 d0 b0 b0 s0 s0 s0 d0 d0";
  assert.equal(row(wait(start(ground), 1).battle), "ddssbbsdd");
  assert.equal(row(wait(start(ground), 2).battle), "ddsssbbdd");
  // It has turned around: the same letter, but the other one of the two
  const { battle, drifts } = wait(start(ground), 3);
  assert.equal(row(battle), "ddsbbssdd");
  assert.equal(battle.board[key(3)]?.terrain, "barge-back");
  assert.equal(drifts, 3);
});

test("whoever stands on it comes along, and what lies there too", () => {
  const state = start("d0 d0 b0 b0 s0 s0 s0 d0 d0", at("welder", 3, 2));
  assert.ok(state.battle);
  const obstacles = { [key(2)]: "drum" };
  const { battle } = wait({ ...state, battle: { ...state.battle, obstacles } }, 1);
  assert.equal(hexKey(findSquad(battle, "d2")?.hex ?? fromOffset(0, 0)), key(5));
  assert.equal(findSquad(battle, "d2")?.health, 20);
  assert.deepEqual(battle.obstacles, { [key(4)]: "drum" });
});

test("without any water it stays, and so it does without a raft", () => {
  for (const ground of ["d0 d0 b0 b0 d0 d0 d0 d0 d0", "d0 d0 s0 s0 d0 d0 d0 d0 d0"]) {
    const { battle, drifts } = wait(start(ground), 2);
    assert.equal(drifts, 0);
    assert.equal(driftOn(rules, battle), null);
  }
});

test("two that meet do not drift over each other", () => {
  const { battle } = wait(start("d0 b0 s0 s0 s0 r0 d0 d0 d0"), 1);
  assert.equal(row(battle).split("b").length - 1, 2);
  assert.equal(row(battle).split("s").length - 1, 3);
});
