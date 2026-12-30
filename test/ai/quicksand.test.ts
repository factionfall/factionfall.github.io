// What the battle AI makes of quicksand (GAME_DESIGN §6).
import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseBattleCommand } from "../../src/ai/battle/choose.ts";
import { sinkingAway } from "../../src/ai/battle/quicksand.ts";
import { applyBattle } from "../../src/core/battle/apply.ts";
import { sinkingNow } from "../../src/core/battle/sink.ts";
import { type BattleState, findSquad, isStanding, type Squad } from "../../src/core/battle/state.ts";
import type { BattleCommand } from "../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../src/core/hex.ts";
import { readMap } from "../../src/core/map.ts";
import { seedRng } from "../../src/core/rng.ts";
import { unitDef } from "../../src/core/rules.ts";
import { at, battleOf, type Ground, rules } from "../fixtures/battle.ts";

const FIRM = "d0 d0 d0 d0 d0 d0 d0 d0 d0";
const SAND = "d0 d0 s0 s0 s0 s0 s0 d0 d0";
const pond: Ground = {
  rules,
  board: readMap({
    id: "pond",
    legend: { d: "deck", s: "sludge" },
    rows: [FIRM, SAND, SAND, SAND, FIRM],
  }),
  attacker: "amber",
  defender: "violet",
};
type Unplaced = ReturnType<typeof at>;
function battleAt(
  own: readonly Unplaced[],
  foes: readonly Unplaced[],
  change: Readonly<Record<string, Partial<Squad>>>,
): BattleState {
  const { battle } = battleOf(own, foes, change, pond);
  assert.ok(battle);
  return battle;
}
function turnOf(start: BattleState): { commands: BattleCommand[]; after: BattleState } {
  let battle = start;
  const commands: BattleCommand[] = [];
  for (;;) {
    const command = chooseBattleCommand(rules, battle, { budget: 3000, mistakes: 0 }, seedRng(1, "test"));
    const result = applyBattle(rules, battle, command);
    assert.ok(result.ok);
    commands.push(command);
    battle = result.battle;
    if (command.type !== "moveSquad") return { commands, after: battle };
  }
}
const partOf = (battle: BattleState, id: string) =>
  sinkingAway(
    rules,
    battle,
    battle.squads.filter(isStanding),
    findSquad(battle, id) as Squad,
    (unit) => unitDef(rules, unit).speed,
  );

test("the deeper somebody has sunk the more it is worth to be out, and less with a friend who can come", () => {
  const foe = at("welder", 8, 0);
  const alone = (sunk: number) => partOf(battleAt([at("welder", 4, 2)], [foe], { a1: { sunk } }), "a1");
  assert.equal(alone(0), 0);
  assert.ok(alone(1) > 0 && alone(2) > alone(1));
  const helped = battleAt([at("welder", 4, 2), at("welder", 3, 0)], [foe], { a1: { sunk: 2 } });
  assert.ok(partOf(helped, "a1") < alone(2));
});

test("pulls a friend out who would be lost", () => {
  const battle = battleAt([at("welder", 1, 1), at("welder", 2, 2)], [at("welder", 8, 0)], {
    a2: { sunk: 2, acted: true },
    d1: { acted: true },
  });
  const { commands, after } = turnOf(battle);
  assert.equal(commands.at(-1)?.type, "rescueSquad");
  assert.equal(findSquad(after, "a2")?.sunk, 0);
});

test("does not stay in it when it can get out", () => {
  const battle = battleAt([at("welder", 2, 2)], [at("welder", 8, 0)], { a1: { sunk: 1 } });
  const { after } = turnOf(battle);
  const own = findSquad(after, "a1") as Squad;
  assert.equal(sinkingNow(rules, after, own), 0, hexKey(own.hex));
  assert.notDeepEqual(own.hex, fromOffset(2, 2));
});
