// Obstacles that throw back whoever is shoved against them (GAME_DESIGN §6). That of `mini`: the cushion throws 3 hexes far. The winch
// pulls (4 hexes away) and pushes (2) 2 hexes far, and everything happens in one row.
import assert from "node:assert/strict";
import { test } from "node:test";
import { findSquad } from "../../../src/core/battle/state.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, raised, refusal, rules } from "../../fixtures/battle.ts";

const lane: Ground = {
  ...{ rules, attacker: "amber", defender: "violet" },
  board: new Map(
    Array.from({ length: 10 }, (_, column) => {
      const hex = fromOffset(column, 0);
      return [hexKey(hex), { hex, terrain: "deck", height: 0 }];
    }),
  ),
};
const key = (column: number) => hexKey(fromOffset(column, 0));
const use = (ability: number, column: number) =>
  ({ type: "useAbility", squad: "a1", ability, target: fromOffset(column, 0) }) as const;
const push = (column: number) => use(1, column);

/** The winch at `own`, an enemy at `foe`, another one at the end, and the cushion. */
function facing(
  own: number,
  foe: number,
  cushion: number,
  ground: Readonly<Record<number, string>> = {},
): GameState {
  const start = battleOf([at("winch", own, 0)], [at("welder", foe, 0), at("welder", 9, 0)], {}, lane);
  assert.ok(start.battle);
  const board = { ...start.battle.board };
  for (const [column, terrain] of Object.entries(ground)) {
    const hex = fromOffset(Number(column), 0);
    board[hexKey(hex)] = { hex, terrain, height: 0 };
  }
  return { ...start, battle: { ...start.battle, board, obstacles: { [key(cushion)]: "cushion" } } };
}
const placeOf = (start: GameState, column: number, ability = 1) =>
  findSquad(play(start, use(ability, column)).battle, "d1")?.hex;

test("whoever is shoved against it flies back over the head of whoever did it", () => {
  const start = facing(3, 4, 6);
  assert.ok(start.battle);
  const { battle, events } = play(start, push(4));
  assert.deepEqual(events.slice(0, 2), [
    { type: "squadShoved", squad: "a1", target: "d1", path: [fromOffset(4, 0), fromOffset(5, 0)] },
    {
      ...{ type: "squadBounced", squad: "d1", by: null, obstacle: "cushion", hex: fromOffset(6, 0) },
      ...{ from: fromOffset(5, 0), to: fromOffset(2, 0), lost: false },
    },
  ]);
  assert.deepEqual(findSquad(battle, "d1")?.hex, fromOffset(2, 0));
  assert.equal(findSquad(battle, "d1")?.health, 20);
  assert.equal(battle.obstacles[key(6)], "cushion");
  assert.deepEqual(
    findSquad(events.reduce(afterEvent, start.battle), "d1")?.hex,
    findSquad(battle, "d1")?.hex,
  );
});

test("also from right beside it, and by a pull", () => {
  const { events } = play(facing(3, 5, 6), push(5));
  assert.ok(events[0]?.type === "squadBounced" && events[0].by === "a1");
  assert.deepEqual(placeOf(facing(3, 5, 6), 5), fromOffset(2, 0));
  assert.deepEqual(placeOf(facing(1, 4, 2), 4, 0), fromOffset(6, 0));
});

test("a shove that ends before it does nothing more", () => {
  assert.deepEqual(placeOf(facing(3, 4, 7), 4), fromOffset(6, 0));
});

test("where there is no room it lands nearer, and not at all without any", () => {
  // Over the edge, then on the winch
  assert.deepEqual(placeOf(facing(0, 1, 3), 1), fromOffset(1, 0));
  assert.equal(refusal(facing(0, 1, 2), push(1)), "noEffect");
  // Too high to get up there: next to the winch is the only place left
  assert.deepEqual(placeOf(raised(facing(3, 4, 6), 2, 0, 2), 4), fromOffset(4, 0));
});

test("it flies over a chasm, but whoever comes down in one is lost", () => {
  assert.deepEqual(placeOf(facing(3, 5, 6, { 4: "shaft" }), 5), fromOffset(2, 0));
  const { battle, events } = play(facing(3, 4, 6, { 2: "shaft" }), push(4));
  assert.equal(findSquad(battle, "d1")?.health, 0);
  assert.ok(events[1]?.type === "squadBounced" && events[1].lost);
  assert.deepEqual(
    events.slice(1, 4).map(({ type }) => type),
    ["squadBounced", "squadFell", "squadRouted"],
  );
});

test("the ground it lands on hurts, and so does a fall", () => {
  const wired = play(facing(3, 4, 6, { 2: "wires" }), push(4));
  assert.ok((findSquad(wired.battle, "d1")?.health ?? 0) < 20);
  let high = facing(3, 4, 6);
  for (const column of [3, 4, 5]) high = raised(high, column, 0, 2);
  assert.equal(findSquad(play(high, push(4)).battle, "d1")?.health, 20 - 2 * 3);
});
