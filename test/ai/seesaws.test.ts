// The rocker of `mini` throws 3 hexes far. Its ends are 3,2 and 4,2, and three hexes behind the second one is a shaft.
import assert from "node:assert/strict";
import { test } from "node:test";
import { tossHarm } from "../../src/ai/battle/seesaws.ts";
import { findSquad } from "../../src/core/battle/state.ts";
import { readMap } from "../../src/core/map.ts";
import { unitDef } from "../../src/core/rules.ts";
import { at, battleOf, type Ground, rules } from "../fixtures/battle.ts";

const parkWith = (behind: string): Ground => ({
  rules,
  board: readMap({
    id: "park",
    legend: { d: "deck", r: "rocker", s: "shaft" },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      `d0 d0 d0 r0 r0 d0 d0 ${behind}0 d0`,
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
    ],
  }),
  attacker: "amber",
  defender: "violet",
});

function harmOf(foes: readonly ReturnType<typeof at>[], behind = "s") {
  const { battle } = battleOf([at("welder", 4, 2)], foes, {}, parkWith(behind));
  const squad = battle && findSquad(battle, "a1");
  assert.ok(squad);
  return tossHarm(rules, battle, squad, (unit) => unitDef(rules, unit).speed);
}

test("whoever would fall from a seesaw has everything to lose, but only if an enemy can get to the other end", () => {
  assert.equal(harmOf([at("slinger", 2, 2)]), unitDef(rules, "welder").health);
  assert.equal(harmOf([at("slinger", 3, 2)]), 0);
});

test("on level ground a flight hurts nobody", () => {
  assert.equal(harmOf([at("slinger", 2, 2)], "d"), 0);
});
