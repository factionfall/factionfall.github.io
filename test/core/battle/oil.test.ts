// Blasts that cover the ground with something that burns (GAME_DESIGN §6). That of `mini`: the oiler hurts nobody and leaves slick,
// which is slippery and burns with harm 4 for one more round.
import assert from "node:assert/strict";
import { test } from "node:test";
import { findSquad } from "../../../src/core/battle/state.ts";
import type { BattleCommand } from "../../../src/core/commands.ts";
import { distance, fromOffset, type HexKey, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, rules } from "../../fixtures/battle.ts";

const deck: Ground = {
  rules,
  board: readMap({
    id: "deck",
    legend: { d: "deck" },
    rows: Array.from({ length: 5 }, () => "d0 d0 d0 d0 d0 d0 d0 d0 d0"),
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row = 2) => hexKey(fromOffset(column, row));
/** The slinger stands at the left edge and shoots at the oiler in the fourth column. */
const shoot: BattleCommand = { type: "hitObstacle", squad: "a1", target: fromOffset(3, 2) };
const FIRE = { harm: 3, until: 1 };

function scene(
  fires: NonNullable<GameState["battle"]>["fires"] = {},
  more: Readonly<Record<string, string>> = {},
): GameState {
  const start = battleOf([at("slinger", 0, 2)], [at("welder", 4, 2)], {}, deck);
  assert.ok(start.battle);
  return { ...start, battle: { ...start.battle, obstacles: { [key(3)]: "oiler", ...more }, fires } };
}

/** What the display makes of the events has to be what has happened. */
function checked(start: GameState, command = shoot) {
  assert.ok(start.battle);
  const result = play(start, command);
  const shown = result.events.reduce(afterEvent, start.battle);
  const { board, obstacles, fires } = result.battle;
  assert.deepEqual([shown.board, shown.obstacles, shown.fires], [board, obstacles, fires]);
  return result;
}
const kinds = ({ board }: NonNullable<GameState["battle"]>, terrain: string) =>
  Object.values(board).filter((field) => field.terrain === terrain).length;

test("it runs out over everything around it and hurts nobody", () => {
  const { battle } = checked(scene());
  assert.equal(kinds(battle, "slick"), 7);
  assert.deepEqual(battle.fires, {});
  assert.equal(findSquad(battle, "d1")?.health, 20);
});

test("over a fire it does not put it out but catches it, all of it at once and everything around it", () => {
  const { battle } = checked(scene({ [key(4)]: FIRE }));
  assert.equal(kinds(battle, "slick"), 0);
  assert.equal(kinds(battle, "rubble"), 7);
  const burning = Object.keys(battle.fires) as HexKey[];
  assert.equal(burning.length, 19);
  for (const one of burning) {
    const hex = battle.board[one]?.hex;
    assert.ok(hex && distance(hex, fromOffset(3, 2)) <= 2);
    assert.equal(battle.fires[one]?.harm, 4);
  }
});

test("a keg beside it sets it alight, whichever of them goes off first", () => {
  for (const target of [fromOffset(3, 2), fromOffset(2, 2)]) {
    const start = scene({}, { [key(2)]: "canister" });
    const { battle } = checked(start, { type: "hitObstacle", squad: "a1", target });
    assert.equal(kinds(battle, "slick"), 0);
    assert.ok(Object.keys(battle.fires).length > 7);
  }
});
