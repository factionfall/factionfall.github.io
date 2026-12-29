// What can be looked up comes from the data of the story, and has a text for everything in it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { abilityEntries, type Entry, groundEntries, obstacleEntries } from "../../src/ui/bookScreen.ts";
import arena from "../../stories/arena/story.ts";
import { rules } from "../fixtures/battle.ts";

const stories = [rules, arena];
const all = stories.flatMap((story) => [
  ...groundEntries(story),
  ...obstacleEntries(story),
  ...abilityEntries(story),
]);

test("every entry has a name and says something, with nothing left to fill in", () => {
  assert.ok(all.length > 0);
  for (const { name, facts } of all) {
    assert.ok(name && facts.length > 0, name);
    for (const text of [name, ...facts])
      assert.doesNotMatch(text, /[{}]|undefined|^(book|field|obstacle|terrain)\./);
  }
});

test("nothing is said twice", () => {
  const key = ({ name, facts }: Entry) => [name, ...facts].join("|");
  for (const story of stories)
    for (const entries of [groundEntries(story), obstacleEntries(story)])
      assert.equal(new Set(entries.map(key)).size, entries.length);
});

test("what is left of a thing that has been used is no entry of its own", () => {
  const left = (rules.obstacles ?? []).flatMap(({ fires, booms, spins }) => [
    fires?.leaves,
    booms?.leaves,
    spins?.leaves,
  ]);
  const spent = left.filter((id) => id !== undefined);
  assert.ok(spent.length > 0);
  assert.equal(obstacleEntries(rules).length <= (rules.obstacles ?? []).length - new Set(spent).size, true);
});
