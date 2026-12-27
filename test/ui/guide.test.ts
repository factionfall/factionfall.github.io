// The tutorial goes on with what the player does, and never holds anybody up.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fromOffset } from "../../src/core/hex.ts";
import type { BattleDef } from "../../src/story/types.ts";
import { createGuide } from "../../src/ui/battle/guide.ts";
import { at, battleOf, rules } from "../fixtures/battle.ts";

const [first] = rules.battles as readonly BattleDef[];
const guideOf = (guide: BattleDef["guide"]) => {
  assert.ok(first && guide);
  return createGuide(rules, { ...first, guide }, "#away");
};
const fight = (unit = "winch") => {
  const { battle } = battleOf([at(unit, 1, 2)], [at("welder", 4, 2)]);
  assert.ok(battle);
  return battle;
};
const MOVE = { type: "moveSquad", squad: "a1", to: fromOffset(0, 2) } as const;
const STRIKE = { type: "attack", squad: "a1", target: "d1" } as const;

test("a step to read waits for the button, one to do for the command", () => {
  const guide = guideOf([
    { id: "hello" },
    { id: "go", until: "moveSquad", at: [{ column: 0, row: 2 }] },
    { id: "end" },
  ]);
  const battle = fight();
  assert.deepEqual(guide.now(battle), { id: "hello", number: 1, all: 3, at: [] });
  guide.next(battle);
  assert.deepEqual(guide.now(battle), { id: "go", number: 2, all: 3, at: [fromOffset(0, 2)] });
  guide.did(STRIKE);
  assert.equal(guide.now(battle)?.id, "go");
  guide.did(MOVE);
  assert.equal(guide.now(battle)?.id, "end");
  guide.next(battle);
  assert.equal(guide.now(battle), null);
});

test("what is wanted can be passed over, and what is done already is not explained", () => {
  const guide = guideOf([{ id: "go", until: "moveSquad" }, { id: "hit", until: "attack" }, { id: "end" }]);
  const battle = fight();
  guide.did(STRIKE);
  guide.next(battle);
  assert.equal(guide.now(battle)?.id, "end");
});

test("nobody is asked for what cannot be done anymore", () => {
  const steps = [
    { id: "kick", until: "hitObstacle" },
    { id: "use", until: "useAbility" },
    { id: "end" },
  ] as const;
  // No obstacle on this board; a winch has abilities, a welder has none
  assert.equal(guideOf(steps).now(fight())?.id, "use");
  assert.equal(guideOf(steps).now(fight("welder"))?.id, "end");
});

test("a decided battle has nothing left to explain", () => {
  assert.equal(guideOf([{ id: "hello" }]).now({ ...fight(), winner: "attacker" }), null);
});
