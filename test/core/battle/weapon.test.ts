// Weapons that burn or freeze (GAME_DESIGN §6). Of `mini`: the medic can do both here, a welder (attack 9, armour 3) gets them.
import assert from "node:assert/strict";
import { test } from "node:test";
import { applyBattle } from "../../../src/core/battle/apply.ts";
import { type BattleState, findSquad, type Squad } from "../../../src/core/battle/state.ts";
import type { BattleCommand } from "../../../src/core/commands.ts";
import { fromOffset } from "../../../src/core/hex.ts";
import type { StoryPack } from "../../../src/story/types.ts";
import { at, battleOf } from "../../fixtures/battle.ts";
import mini from "../../fixtures/stories/mini/story.ts";

const smithy: StoryPack = {
  ...mini,
  units: mini.units.map((one) =>
    one.id === "medic"
      ? {
          ...one,
          abilities: [
            { use: "ignite", range: 3, attacks: 2, harm: 5 },
            { use: "chill", range: 3, attacks: 1 },
          ],
        }
      : one,
  ),
};
function field(active: string, change: Partial<Squad> = {}): BattleState {
  const { battle } = battleOf([at("welder", 0, 2), at("medic", 0, 4)], [at("welder", 1, 2)], { a1: change });
  assert.ok(battle);
  return { ...battle, active };
}
function run(battle: BattleState, command: BattleCommand) {
  const result = applyBattle(smithy, battle, command);
  assert.ok(result.ok, "refused");
  const squad = (id: string) => findSquad(result.battle, id) as Squad;
  return { ...result, squad, hits: result.events.filter(({ type }) => type === "squadHit").length };
}
const use = (ability: number, column = 0, row = 2): BattleCommand => ({
  ...{ type: "useAbility", squad: "a2", ability, target: fromOffset(column, row) },
});
const attack: BattleCommand = { type: "attack", squad: "a1", target: "d1" };

test("somebody else gets the weapon, and the later one replaces the other", () => {
  const burning = run(field("a2"), use(0));
  assert.deepEqual(burning.squad("a1").weapon, { attacks: 2, harm: 5 });
  const icy = run({ ...field("a2", { weapon: { attacks: 2, harm: 5 } }) }, use(1));
  assert.deepEqual(icy.squad("a1").weapon, { attacks: 1, harm: 0 });
  const refused = (battle: BattleState, command: BattleCommand) => {
    const result = applyBattle(smithy, battle, command);
    return result.ok ? null : result.reason;
  };
  assert.equal(refused(field("a2", { weapon: { attacks: 2, harm: 5 } }), use(0)), "noEffect");
  assert.equal(refused(field("a2"), use(0, 1, 2)), "noTarget");
  assert.equal(refused(field("a2"), use(0, 0, 4)), "noTarget");
});

test("fire does more harm past armour, attack by attack, and not in an answer", () => {
  const first = run(field("a1", { weapon: { attacks: 2, harm: 5 } }), attack);
  assert.equal(first.squad("d1").health, 20 - 6 - 5);
  assert.equal(first.hits, 2);
  assert.deepEqual(first.squad("a1").weapon, { attacks: 1, harm: 5 });
  assert.equal(run(field("a1", { weapon: { attacks: 1, harm: 5 } }), attack).squad("a1").weapon, null);
  const answer = run(field("d1", { weapon: { attacks: 2, harm: 5 } }), {
    type: "attack",
    squad: "d1",
    target: "a1",
  });
  assert.equal(answer.squad("d1").health, 20 - 6);
  assert.deepEqual(answer.squad("a1").weapon, { attacks: 2, harm: 5 });
});

test("whoever is hit by ice strikes nobody back in this round", () => {
  const { squad, hits } = run(field("a1", { weapon: { attacks: 1, harm: 0 } }), attack);
  assert.equal(hits, 1);
  assert.equal(squad("d1").health, 20 - 6);
  assert.ok(squad("d1").countered);
});
