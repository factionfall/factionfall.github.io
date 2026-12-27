// Whoever rests beside something that heals (GAME_DESIGN §6). `mini` has nothing of the kind, so its beacon becomes it: 5 health.
import assert from "node:assert/strict";
import { test } from "node:test";
import { mendAt, restOnGround } from "../../../src/core/battle/effects.ts";
import { soothedAt } from "../../../src/core/battle/rally.ts";
import { type BattleState, changeSquad, findSquad } from "../../../src/core/battle/state.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import type { Rules } from "../../../src/core/rules.ts";
import { at, battleOf, rules } from "../../fixtures/battle.ts";

const kind: Rules = {
  ...rules,
  terrain: [
    ...rules.terrain,
    { id: "well", moveCost: 1, mends: { amount: 6, to: "deck" } },
    { id: "coals", moveCost: 1, harm: 3 },
  ],
  obstacles: [...(rules.obstacles ?? []), { id: "tree", soothes: 5 }],
};
const { battle: start } = battleOf([at("welder", 1, 2)], [at("welder", 2, 2)]);
assert.ok(start);

function rest(health: number, terrain?: string) {
  assert.ok(start);
  const place = hexKey(fromOffset(1, 2));
  const field = start.board[place];
  assert.ok(field);
  const battle: BattleState = {
    ...changeSquad(start, "a1", { health }),
    obstacles: { [hexKey(fromOffset(0, 2))]: "tree", [hexKey(fromOffset(1, 1))]: "tree" },
    board: { ...start.board, [place]: { ...field, terrain: terrain ?? field.terrain } },
  };
  const squad = findSquad(battle, "a1");
  assert.ok(squad);
  const promised = mendAt(kind, battle, squad.hex, squad);
  const after = restOnGround(kind, battle, "a1");
  const healed = (findSquad(after.battle, "a1")?.health ?? 0) - health;
  // What the preview says is what happens
  if (terrain !== "coals") assert.equal(healed, promised);
  return { after, healed, types: after.events.map(({ type }) => type) };
}

test("whoever ends a turn beside it gets health back, two of them do no more than one", () => {
  const { after, healed, types } = rest(10);
  assert.equal(healed, 5);
  assert.deepEqual(types, ["squadHealed"]);
  // It is still there
  assert.equal(soothedAt(kind, after.battle, fromOffset(1, 2)), 5);
});

test("never more than is missing, and nothing for whoever is well", () => {
  assert.equal(rest(18).healed, 2);
  assert.deepEqual(rest(20).types, []);
});

test("a spring below adds to it, and is kept if there is nothing left to heal", () => {
  assert.equal(rest(5, "well").healed, 11);
  assert.deepEqual(rest(5, "well").types, ["squadHealed", "squadHealed", "terrainChanged"]);
  assert.deepEqual(rest(16, "well").types, ["squadHealed"]);
});

test("where the ground does harm nobody rests", () => {
  assert.equal(rest(10, "coals").healed, -3);
});
