// Whoever drains heals by a part of the damage they do (GAME_DESIGN §6). Of `mini`: the welder strikes a neighbour.
import assert from "node:assert/strict";
import { test } from "node:test";
import { applyBattle } from "../../../src/core/battle/apply.ts";
import { foresee } from "../../../src/core/battle/foresee.ts";
import type { BattleEvent } from "../../../src/core/commands.ts";
import type { GameState } from "../../../src/core/state.ts";
import type { StoryPack } from "../../../src/story/types.ts";
import { previewMarks } from "../../../src/ui/battle/preview.ts";
import { at, battleOf } from "../../fixtures/battle.ts";
import mini from "../../fixtures/stories/mini/story.ts";

const thirsty = (unit: string): StoryPack => ({
  ...mini,
  units: mini.units.map((one) => (one.id === unit ? { ...one, drains: 50 } : one)),
});
const strike = { type: "attack", squad: "a1", target: "d1" } as const;
const fight = ({ battle }: GameState, story = thirsty("hulk")) => {
  assert.ok(battle);
  const result = applyBattle(story, battle, strike);
  assert.ok(result.ok);
  return result;
};
const own = (events: readonly BattleEvent[]) =>
  events.filter(({ type }) => type === "squadHit" || type === "squadHealed" || type === "squadRouted");
const pair = (changes: Parameters<typeof battleOf>[2]) =>
  battleOf([at("hulk", 0, 2)], [at("welder", 1, 2)], changes);
const healed = (events: readonly BattleEvent[]) =>
  events.flatMap((event) =>
    event.type === "squadHealed" ? [[event.target, event.amount, event.health]] : [],
  );

test("a blow gives back a part of the health it has taken, before the answer comes", () => {
  const events = own(fight(pair({ a1: { health: 30 } })).events);
  assert.deepEqual(
    events.slice(0, 2).map(({ type }) => type),
    ["squadHit", "squadHealed"],
  );
  // 8 damage
  assert.deepEqual(healed(events), [["a1", 4, 34]]);
  const answer = events.at(-1);
  assert.ok(answer?.type === "squadHit" && answer.target === "a1" && answer.health < 34);
});

test("never above full health, and nothing at all when nothing is missing", () => {
  assert.deepEqual(healed(fight(pair({ a1: { health: 39 } })).events), [["a1", 1, 40]]);
  assert.deepEqual(healed(fight(pair({})).events), []);
});

test("only what has been taken counts: no shield, no hit warded off, nothing beyond the last health", () => {
  assert.deepEqual(healed(fight(pair({ a1: { health: 30 }, d1: { shield: 90 } })).events), []);
  assert.deepEqual(healed(fight(pair({ a1: { health: 30 }, d1: { ward: 1 } })).events), []);
  // Half of 3, rounded up: a bite is never for nothing
  assert.deepEqual(healed(fight(pair({ a1: { health: 30 }, d1: { health: 3 } })).events), [["a1", 2, 32]]);
});

test("an answer drains as well, but nobody who has fallen", () => {
  const start = battleOf([at("welder", 0, 2)], [at("hulk", 1, 2)], { d1: { health: 25 } });
  const events = fight(start).events;
  const [heal] = healed(events);
  assert.equal(heal?.[0], "d1");
  const last = battleOf([at("welder", 0, 2)], [at("hulk", 1, 2)], { d1: { health: 1 } });
  assert.deepEqual(healed(fight(last).events), []);
});

test("the preview shows what is left after bite and answer", () => {
  const story = thirsty("hulk");
  const state = pair({ a1: { health: 30 }, d1: { health: 3 } });
  const foreseen = foresee(story, state, strike);
  assert.ok(foreseen.ok && state.battle);
  const marks = previewMarks(state.battle, foreseen.events);
  assert.deepEqual(marks.health.find(({ squad }) => squad === "a1")?.after, [32, 32]);
  const lasting = pair({ a1: { health: 20 } });
  assert.ok(lasting.battle);
  // With luck, unlike the others here
  const lucky = { ...lasting, battle: { ...lasting.battle, luck: 25 } };
  const wide = foresee(story, lucky, strike);
  assert.ok(wide.ok);
  const heal = wide.events.find(({ event }) => event.type === "squadHealed");
  assert.ok(heal?.span && heal.span.health[0] < heal.span.health[1]);
});
