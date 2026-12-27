// Ground on which every blow counts for more (GAME_DESIGN §6). `mini` has none, so its deck becomes one: 50 %.
import assert from "node:assert/strict";
import { test } from "node:test";
import { burstDamageOf, damageOf } from "../../../src/core/battle/attack.ts";
import { findSquad } from "../../../src/core/battle/state.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import type { Rules } from "../../../src/core/rules.ts";
import { at, battleOf, rules } from "../../fixtures/battle.ts";

const wild: Rules = { ...rules, terrain: [...rules.terrain, { id: "wild", moveCost: 1, fierce: 50 }] };
const { battle } = battleOf([at("welder", 1, 2)], [at("welder", 2, 2)]);
assert.ok(battle);

/** Damage of a1 against d1, with these columns of row 2 wild. */
function damage(...columns: readonly number[]): number {
  assert.ok(battle);
  const board = { ...battle.board };
  for (const column of columns) {
    const field = board[hexKey(fromOffset(column, 2))];
    assert.ok(field);
    board[hexKey(field.hex)] = { ...field, terrain: "wild" };
  }
  const now = { ...battle, board };
  const [one, other] = [findSquad(now, "a1"), findSquad(now, "d1")];
  assert.ok(one && other);
  assert.equal(burstDamageOf(wild, now, other, 13), columns.includes(2) ? 15 : 10);
  return damageOf(wild, now, one, other);
}

test("whoever stands on it strikes harder and is struck harder, both together count twice", () => {
  const plain = damage();
  assert.equal(damage(1), Math.floor(plain * 1.5));
  assert.equal(damage(2), Math.floor(plain * 1.5));
  assert.equal(damage(1, 2), plain * 2);
  // Beside it nothing happens
  assert.equal(damage(0), plain);
});
