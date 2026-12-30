import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { peopleJobs, peoplesText, playPeoples, tuned } from "../../scripts/lib/peoples.mjs";
import { readPack, storiesRoot } from "../../scripts/lib/stories.mjs";

const arena = await readPack(join(storiesRoot, "arena"));
const [ladder] = arena.ladders;
const usual = { games: 2, seed: 1, sizes: ["skirmish", "fray"] };
const health = (rules, id) => rules.units.find((unit) => unit.id === id).health;

test("every pairing from either side, on the same place", () => {
  const jobs = peopleJobs(ladder, usual);
  assert.equal(jobs.length, 2 * 15 * 2);
  const [one, two] = jobs;
  assert.deepEqual(two, { ...one, own: one.other, other: one.own });
  assert.deepEqual([...new Set(jobs.map(({ size }) => size))], usual.sizes);
  const dwarves = peopleJobs(ladder, { ...usual, faction: "dwarves" });
  assert.equal(dwarves.length, 2 * 5 * 2);
  assert.ok(dwarves.every(({ own, other }) => [own, other].includes("dwarves")));
  assert.throws(() => peopleJobs(ladder, { ...usual, faction: "elves" }), /Unknown faction/);
  const pairing = peopleJobs(ladder, { ...usual, faction: "dwarves", against: "orcs" });
  assert.deepEqual(
    new Set(pairing.map(({ own, other }) => [own, other].sort().join())),
    new Set(["dwarves,orcs"]),
  );
  assert.equal(pairing.length, 2 * usual.games);
  assert.throws(() => peopleJobs(ladder, { ...usual, against: "orcs" }), /two factions/);
  assert.throws(() => peopleJobs(ladder, { ...usual, sizes: ["huge"] }), /Unknown size/);
});

test("other values reach every rank, and the pack stays as it is", () => {
  const before = health(arena, "dwarves.axeman");
  const rules = tuned(arena, ["dwarves.health=+50%", "dwarves.axeman.speed=+1"]);
  assert.equal(health(rules, "dwarves.axeman"), Math.round(before * 1.5));
  assert.equal(health(rules, "dwarves.golem.3"), Math.round(health(arena, "dwarves.golem.3") * 1.5));
  assert.equal(health(rules, "orcs.troll"), health(arena, "orcs.troll"));
  assert.equal(health(arena, "dwarves.axeman"), before);
  const guard = (one) => one.units.find(({ id }) => id === "humans.guard.2").abilities[0].reload;
  assert.equal(guard(tuned(arena, ["humans.guard.abilities.0.reload=+1"])), guard(arena) + 1);
  for (const wrong of ["dwarfs.health=+5%", "dwarves.helth=+5%", "dwarves.health=5"])
    assert.throws(() => tuned(arena, [wrong]), /cannot tune/);
});

test("a battle has a winner, and the table counts it for both", () => {
  const jobs = peopleJobs(ladder, { ...usual, games: 1, faction: "orcs" }).slice(0, 2);
  const results = jobs.map((job) => playPeoples(arena, ladder, job, "easy"));
  for (const [index, { winner }] of results.entries())
    assert.ok([jobs[index].own, jobs[index].other].includes(winner));
  const text = peoplesText(jobs, [{ winner: "orcs", round: 5 }, null]);
  assert.match(text, /^orcs .* 100 /m);
  assert.match(text, /1 battles not played/);
});
