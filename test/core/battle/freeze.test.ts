// Blasts that change the ground (GAME_DESIGN §6). That of `mini`: the chiller has attack 6, radius 1, and leaves frost, which is slippery.
import assert from "node:assert/strict";
import { test } from "node:test";
import { findSquad } from "../../../src/core/battle/state.ts";
import type { BattleCommand } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, rules } from "../../fixtures/battle.ts";

const deck: Ground = {
  rules,
  board: readMap({
    id: "deck",
    legend: { d: "deck" },
    rows: Array.from({ length: 3 }, () => "d0 d0 d0 d0 d0 d0 d0 d0 d0"),
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row = 1) => hexKey(fromOffset(column, row));
/** The slinger stands at the left edge and shoots at the chiller in the fourth column. */
const shoot: BattleCommand = { type: "hitObstacle", squad: "a1", target: fromOffset(3, 1) };

function scene(
  ground: Readonly<Record<number, string>> = {},
  more: Readonly<Record<string, string>> = {},
  fires: NonNullable<GameState["battle"]>["fires"] = {},
): GameState {
  const start = battleOf([at("slinger", 0, 1)], [at("welder", 4, 1)], {}, deck);
  assert.ok(start.battle);
  const board = { ...start.battle.board };
  for (const [column, terrain] of Object.entries(ground))
    board[key(Number(column))] = { hex: fromOffset(Number(column), 1), terrain, height: 0 };
  const obstacles = { [key(3)]: "chiller", ...more };
  return { ...start, battle: { ...start.battle, board, obstacles, fires } };
}

/** What the display makes of the events has to be what has happened. */
function checked(start: GameState) {
  assert.ok(start.battle);
  const result = play(start, shoot);
  const shown = result.events.reduce(afterEvent, start.battle);
  const { board, obstacles, fires } = result.battle;
  assert.deepEqual([shown.board, shown.obstacles, shown.fires], [board, obstacles, fires]);
  return result;
}
const frozen = ({ board }: NonNullable<GameState["battle"]>) =>
  Object.values(board).filter(({ terrain }) => terrain === "frost").length;

test("the ground around it freezes, also below whoever stands there, and it hurts them", () => {
  const { battle, events } = checked(scene());
  assert.equal(frozen(battle), 7);
  assert.equal(battle.board[key(4)]?.terrain, "frost");
  assert.ok((findSquad(battle, "d1")?.health ?? 20) < 20);
  assert.ok(events.some((event) => event.type === "groundBurnt" && event.covered));
});

test("a chasm, a gate and what stands below an obstacle stay as they are", () => {
  const { battle } = checked(scene({ 2: "lift", 4: "shaft" }, { [key(3, 0)]: "slab" }));
  assert.equal(battle.board[key(2)]?.terrain, "lift");
  assert.equal(battle.board[key(4)]?.terrain, "shaft");
  assert.equal(battle.board[key(3, 0)]?.terrain, "deck");
});

test("it puts out fire, and water becomes ice", () => {
  const { battle } = checked(scene({ 2: "coolant" }, {}, { [key(4)]: { harm: 3, until: 9 } }));
  assert.deepEqual(battle.fires, {});
  assert.equal(battle.board[key(2)]?.terrain, "frost");
});

test("whoever is pushed onto it slides on", () => {
  const start = battleOf([at("winch", 3, 1)], [at("welder", 4, 1)], {}, deck);
  assert.ok(start.battle);
  const board = { ...start.battle.board };
  for (const column of [5, 6, 7])
    board[key(column)] = { hex: fromOffset(column, 1), terrain: "frost", height: 0 };
  const push: BattleCommand = { type: "useAbility", squad: "a1", ability: 1, target: fromOffset(4, 1) };
  const { battle } = play({ ...start, battle: { ...start.battle, board } }, push);
  assert.deepEqual(findSquad(battle, "d1")?.hex, fromOffset(8, 1));
});
