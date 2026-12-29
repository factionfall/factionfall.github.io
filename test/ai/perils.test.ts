// The gangway of `mini` is held by a cleat, its heap slides down to the right, and its barge drifts 2 hexes after each round.
import assert from "node:assert/strict";
import { test } from "node:test";
import { landings, nearer, perils } from "../../src/ai/battle/perils.ts";
import { type BattleState, isStanding } from "../../src/core/battle/state.ts";
import { fromOffset, type HexKey, hexKey } from "../../src/core/hex.ts";
import { readMap } from "../../src/core/map.ts";
import { unitDef } from "../../src/core/rules.ts";
import { at, battleOf, type Ground, rules } from "../fixtures/battle.ts";

const ground = (...rows: string[]): Ground => ({
  rules,
  board: readMap({
    id: "ground",
    legend: { d: "deck", g: "gangway", s: "shaft", h: "heap", b: "barge" },
    rows: ["d0 d0 d0 d0 d0 d0 d0 d0 d0", ...rows, "d0 d0 d0 d0 d0 d0 d0 d0 d0"],
  }),
  attacker: "amber",
  defender: "violet",
});
const key = (column: number, row: number): HexKey => hexKey(fromOffset(column, row));

function battleAt(
  where: Ground,
  own: ReturnType<typeof at>,
  foe: ReturnType<typeof at>,
  obstacles: BattleState["obstacles"] = {},
): BattleState {
  const { battle } = battleOf([own], [foe], {}, where);
  assert.ok(battle);
  return { ...battle, obstacles };
}
const harmOf = (battle: BattleState) =>
  perils(rules, battle, (unit) => unitDef(rules, unit).speed).get("a1") ?? 0;

test("whoever stays on a bridge has everything to lose, but only if an enemy can get to the post", () => {
  const gorge = ground("d0 d0 s0 s0 s0 d0 d0 d0 d0", "d0 d0 g0 g0 g0 d0 d0 d0 d0");
  const post = { [key(5, 2)]: "cleat" };
  const whole = unitDef(rules, "welder").health;
  assert.equal(harmOf(battleAt(gorge, at("welder", 3, 2), at("welder", 8, 1), post)), whole);
  assert.equal(harmOf(battleAt(gorge, at("welder", 3, 2), at("welder", 8, 1))), 0);
  assert.equal(harmOf(battleAt(gorge, at("welder", 0, 2), at("welder", 8, 1), post)), 0);
});

test("below a slope it is dangerous while something loud is close to it", () => {
  const slope = ground("d0 d0 h0 h0 d0 d0 d0 d0 d0", "d0 d0 d0 d0 d0 d0 d0 d0 d0");
  const own = at("welder", 5, 1);
  assert.ok(harmOf(battleAt(slope, own, at("welder", 6, 0), { [key(3, 0)]: "klaxon" })) > 0);
  assert.equal(harmOf(battleAt(slope, own, at("welder", 6, 0))), 0);
});

test("a raft that brings somebody closer to the enemy counts as a part of the way", () => {
  const lake = ground("d0 d0 s0 s0 s0 s0 d0 d0 d0", "d0 d0 b0 b0 s0 s0 d0 d0 d0");
  const battle = battleAt(lake, at("welder", 2, 2), at("welder", 8, 2));
  const [own] = battle.squads;
  assert.ok(own);
  const to = landings(rules, battle)?.get(key(2, 2));
  assert.equal(nearer(battle.squads.filter(isStanding), own, to), 2);
  const dry = battleAt(ground("d0 d0 d0 d0 d0 d0 d0 d0 d0"), at("welder", 0, 0), at("welder", 8, 0));
  assert.equal(landings(rules, dry), null);
});
