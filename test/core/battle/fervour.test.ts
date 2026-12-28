// Whoever has fervour does more damage for everybody who has fallen (GAME_DESIGN §6). Of `mini`: hulk, attack 11, on a welder.
import assert from "node:assert/strict";
import { test } from "node:test";
import { damageOf } from "../../../src/core/battle/attack.ts";
import { fervourOf } from "../../../src/core/battle/fervour.ts";
import type { StoryPack } from "../../../src/story/types.ts";
import { squadFacts } from "../../../src/ui/battle/squadText.ts";
import { at, battleOf } from "../../fixtures/battle.ts";
import mini from "../../fixtures/stories/mini/story.ts";

const wild: StoryPack = {
  ...mini,
  units: mini.units.map((one) => (one.id === "hulk" ? { ...one, fervour: { each: 25, most: 50 } } : one)),
};
/** The hulk and its target, and so many others who have fallen on each side. */
const field = (own: number, theirs: number) => {
  const rest = [at("slinger", 0, 0), at("slinger", 1, 0), at("slinger", 3, 0), at("slinger", 4, 0)];
  const gone = (side: string, count: number) =>
    Object.fromEntries(Array.from({ length: count }, (_, index) => [`${side}${index + 2}`, { health: 0 }]));
  const { battle } = battleOf(
    [at("hulk", 0, 2), ...rest.slice(0, own)],
    [at("welder", 1, 2), ...rest.slice(own, own + theirs)],
    { ...gone("a", own), ...gone("d", theirs) },
  );
  const [hulk, welder] = ["a1", "d1"].map((id) => battle?.squads.find((squad) => squad.id === id));
  assert.ok(battle && hulk && welder);
  return { battle, hulk, welder };
};

test("everybody who has fallen counts, on whichever side, up to a limit", () => {
  const damage = (own: number, theirs: number) => {
    const { battle, hulk, welder } = field(own, theirs);
    return damageOf(wild, battle, hulk, welder);
  };
  // 11 against 3 armour
  assert.deepEqual([damage(0, 0), damage(1, 0), damage(0, 1)], [8, 10, 10]);
  assert.deepEqual([damage(1, 1), damage(2, 2)], [12, 12]);
});

test("nobody else gets anything out of it", () => {
  const { battle, hulk, welder } = field(1, 1);
  assert.equal(fervourOf(wild, battle, welder), 0);
  assert.equal(fervourOf(mini, battle, hulk), 0);
});

test("its card says how much it is by now", () => {
  const told = (own: number) => {
    const { battle, hulk } = field(own, 0);
    return squadFacts(wild, hulk, battle).some((fact) => fact.includes("+25"));
  };
  assert.deepEqual([told(0), told(1)], [false, true]);
});
