// Banners (GAME_DESIGN §6). That of `mini`: the beacon adds 50 % for whoever stands beside it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { rallyAt } from "../../../src/core/battle/rally.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import type { GameState } from "../../../src/core/state.ts";
import { at, battleOf, play, rules } from "../../fixtures/battle.ts";

function withBeacon(start: GameState, ...places: readonly (readonly [number, number])[]): GameState {
  assert.ok(start.battle);
  const obstacles = Object.fromEntries(
    places.map(([column, row]) => [hexKey(fromOffset(column, row)), "beacon"]),
  );
  return { ...start, battle: { ...start.battle, obstacles } };
}
function damages(start: GameState): number[] {
  const { events } = play(start, { type: "attack", squad: "a1", target: "d1" });
  return events.flatMap((event) => (event.type === "squadHit" ? [event.damage] : []));
}

test("whoever stands beside it strikes harder, and the answer too if its giver stands there", () => {
  const start = battleOf([at("welder", 1, 2)], [at("welder", 2, 2)]);
  const [plain = 0, answer = 0] = damages(start);
  const more = (damage: number) => Math.floor(damage * 1.5);
  // Behind the attacker, then between both
  assert.deepEqual(damages(withBeacon(start, [0, 2])), [more(plain), answer]);
  assert.deepEqual(damages(withBeacon(start, [1, 1])), [more(plain), more(answer)]);
});

test("two of them do no more than one", () => {
  const start = withBeacon(battleOf([at("welder", 1, 2)], [at("welder", 2, 2)]), [0, 2], [1, 1]);
  assert.ok(start.battle);
  assert.equal(rallyAt(rules, start.battle, fromOffset(1, 2)), 50);
  assert.equal(rallyAt(rules, start.battle, fromOffset(4, 2)), 0);
});
