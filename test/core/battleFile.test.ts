import assert from "node:assert/strict";
import { test } from "node:test";
import { playBattle } from "../../src/ai/battle/skill.ts";
import { apply } from "../../src/core/apply.ts";
import { createPrompter, readRecording, toRecording } from "../../src/core/battleFile.ts";
import type { Command } from "../../src/core/commands.ts";
import type { GameState } from "../../src/core/state.ts";
import { at, battleOf, rules } from "../fixtures/battle.ts";

const begin: GameState = {
  ...battleOf([at("slinger", 0, 2), at("welder", 0, 1)], [at("welder", 4, 2), at("slinger", 4, 1)]),
  controllers: { amber: "ai", violet: "human" },
};
const commands: Command[] = [];
let state = begin;
while (!state.battle?.winner && commands.length < 200) {
  const command = playBattle(rules, state);
  const result = apply(rules, state, command);
  assert.ok(result.ok);
  commands.push(command);
  ({ state } = result);
}
/** As it comes back out of a file. */
const file = (change: (save: Record<string, unknown>) => unknown = (save) => save): unknown => {
  const save = JSON.parse(JSON.stringify(toRecording(rules, state, { from: begin, commands }, "yard")));
  return change(save);
};

test("a battle comes back out of its file as it was played", () => {
  const read = readRecording(rules, file());
  assert.ok(read.ok);
  assert.deepEqual(read.recording.commands, commands);
  assert.equal(read.recording.end.winner, state.battle?.winner);
  assert.equal(read.recording.place, "yard");
  assert.deepEqual(read.recording.state.controllers, { amber: "ai", violet: "human" });
});

test("where two people have played, whoever watches takes the side of the attacker", () => {
  const people = { amber: "human", violet: "human" };
  const read = readRecording(
    rules,
    file((save) => ({ ...save, replay: { commands, from: { ...begin, controllers: people } } })),
  );
  assert.ok(read.ok);
  assert.deepEqual(read.recording.state.controllers, { amber: "human", violet: "ai" });
});

test("what does not lead to the same end is not shown", () => {
  const reason = (value: unknown) => {
    const read = readRecording(rules, value);
    return read.ok ? null : read.reason;
  };
  const replaced = (replay: unknown) => reason(file((save) => ({ ...save, replay })));
  assert.equal(replaced({ from: begin, commands: commands.slice(0, -1) }), "older");
  assert.equal(replaced({ from: begin, commands: [{ type: "attack" }, null, 7] }), "older");
  assert.equal(replaced({ from: begin, commands: "all" }), "damaged");
  assert.equal(replaced({ from: { ...begin, battle: { squads: 3 } }, commands }), "damaged");
  assert.equal(replaced({ commands }), "damaged");
  assert.equal(replaced(null), "older");
  assert.equal(reason(null), "noSave");
  assert.equal(reason(file((save) => ({ ...save, story: "another" }))), "otherStory");
});

test("the prompter speaks until somebody goes another way", () => {
  const prompter = createPrompter(commands);
  const [first, second] = commands;
  assert.ok(first && second);
  assert.equal(prompter.next(), first);
  prompter.step(first);
  assert.equal(prompter.next(), second);
  prompter.step({ type: "retreat" } as Command);
  assert.equal(prompter.next(), null);
  // Taken back
  prompter.step(null);
  assert.equal(prompter.next(), second);
  for (const command of commands.slice(1)) prompter.step(command);
  assert.equal(prompter.next(), null);
});
