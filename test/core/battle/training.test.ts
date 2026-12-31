// The weaker of two people hands out trainings (GAME_DESIGN §6).
import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseBattleCommand } from "../../../src/ai/battle/choose.ts";
import { SKILLS } from "../../../src/ai/battle/skill.ts";
import { apply, legalCommands, revealsNothing } from "../../../src/core/apply.ts";
import type { BattleState, Trainings } from "../../../src/core/battle/state.ts";
import { battleEvents, type Command } from "../../../src/core/commands.ts";
import { trained, unitDef } from "../../../src/core/rules.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, rules } from "../../fixtures/battle.ts";

function start(more: Partial<Trainings> = {}) {
  const state = battleOf([at("welder", 1, 2), at("welder", 0, 4)], [at("welder", 4, 2)]);
  assert.ok(state.battle);
  const trainings: Trainings = { side: "attacker", left: 3, each: 2, times: 1, ...more };
  return { ...state, battle: { ...state.battle, active: "a1", trainings } };
}
const train = (target: string, growth = "stout"): Command => ({
  ...{ type: "trainSquad", squad: "a1", target, growth },
});
function play(state: GameState & { battle: BattleState }, command: Command) {
  const result = apply(rules, state, command);
  assert.ok(result.ok, result.ok ? "" : result.reason);
  const { battle } = result.state;
  assert.ok(battle);
  // The display works everything out from the events
  assert.deepEqual(battleEvents(result.events).reduce(afterEvent, state.battle), battle);
  assert.ok(revealsNothing(result.events), "it can be taken back");
  return { ...result.state, battle };
}
const unitOf = ({ battle }: { readonly battle: BattleState }, id: string) =>
  battle.squads.find((squad) => squad.id === id) ?? assert.fail();

test("a training makes any own squad better for the rest of the battle and costs no turn", () => {
  const before = start();
  const after = play(play(before, train("a2")), train("a2", "sharp"));
  const [old, now] = [unitDef(rules, "welder"), unitDef(rules, unitOf(after, "a2").unit)];
  assert.deepEqual([now.health, now.attack], [old.health + 3, old.attack + 1]);
  assert.equal(unitOf(after, "a2").health, unitOf(before, "a2").health + 3);
  assert.equal(after.battle.trainings?.left, 1);
  assert.equal(after.battle.active, "a1");
});

test("only so many for one squad, only for own ones, and only as long as there are any", () => {
  const refused = (state: GameState, command: Command) =>
    assert.equal(apply(rules, state, command).ok, false);
  const twice = play(play(start(), train("a2")), train("a2"));
  refused(twice, train("a2"));
  refused(twice, train("d1"));
  refused(twice, train("a1", "nothing"));
  refused(play(twice, train("a1")), train("a1"));
  refused(start({ side: "defender" }), train("a1"));
});

test("one can be worth several growths at once", () => {
  const after = play(start({ times: 3, each: 1 }), train("a2"));
  assert.equal(unitDef(rules, unitOf(after, "a2").unit).health, unitDef(rules, "welder").health + 9);
  assert.equal(after.battle.trainings?.left, 2);
  assert.equal(apply(rules, after, train("a2")).ok, false);
});

test("it can wait: everything else is allowed as well", () => {
  const types = new Set(legalCommands(rules, start(), "amber").map(({ type }) => type));
  assert.ok(types.has("trainSquad") && types.has("moveSquad") && types.has("endTurn"));
});

test("whoever plays for a person hands them out at once, to everybody in turn", () => {
  let state: ReturnType<typeof play> = start();
  for (const target of ["a1", "a2", "a1"]) {
    const command = chooseBattleCommand(rules, state.battle, SKILLS.easy, state.random);
    assert.ok(command.type === "trainSquad" && command.target === target);
    state = play(state, command);
  }
  assert.notEqual(chooseBattleCommand(rules, state.battle, SKILLS.easy, state.random).type, "trainSquad");
});

test("whoever carries something still does after a training", () => {
  assert.equal(trained("welder~stout+clamp", "sharp"), "welder~stout~sharp+clamp");
  assert.equal(trained("welder", "sharp"), "welder~sharp");
});
