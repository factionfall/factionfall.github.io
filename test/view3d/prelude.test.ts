import assert from "node:assert/strict";
import { test } from "node:test";
import { freeBattle, freePlaces, readFreeChoice } from "../../src/core/ladderFree.ts";
import { afterwards, fitting, readWaiting, type Waiting } from "../../src/prelude.ts";
import type { PreludeDef } from "../../src/story/skit.ts";
import { laneOf, marchAt } from "../../src/view3d/Prelude.ts";
import { fitted, roleAt } from "../../src/view3d/skit.ts";
import arena from "../../stories/arena/story.ts";

const chasms = new Set(arena.terrain.flatMap((terrain) => ("chasm" in terrain ? [terrain.id] : [])));
const [ladder] = arena.ladders;
assert.ok(ladder);
const def = ladder;
const battleAt = (place: string) => {
  const { battle } = freeBattle(arena, def, { ...readFreeChoice(arena, def, null), place }, 1);
  assert.ok(battle);
  return battle;
};
const scene: PreludeDef = {
  ...{ id: "test", lasts: 5000, arrives: 1000, still: 10 },
  cast: { one: { unit: "somebody", at: -4 }, map: { thing: "map", at: 0, before: 1 } },
  cues: [{ at: 0, who: "one", to: 9, lasts: 1000 }],
};

test("a scene has a free and level row on most places of the ladder, and none where there is a hole in each", () => {
  const places = freePlaces(def);
  const roomy = places.filter((place) => laneOf(battleAt(place), chasms));
  assert.ok(roomy.length > places.length * 0.6, `only ${roomy.length} of ${places.length}`);
  const battle = battleAt(roomy[0] ?? assert.fail());
  const [chasm = assert.fail()] = chasms;
  const rows = new Set<number>();
  const holed = Object.entries(battle.board).map(([key, field]) => {
    if (rows.has(field.hex.r)) return [key, field] as const;
    rows.add(field.hex.r);
    return [key, { ...field, terrain: chasm }] as const;
  });
  assert.equal(laneOf({ ...battle, board: Object.fromEntries(holed) }, chasms), null);
});

test("the armies come from their sides and end where the battle begins", () => {
  for (const place of freePlaces(def)) {
    const battle = battleAt(place);
    const before = marchAt(battle, chasms, 0);
    const after = marchAt(battle, chasms, 1);
    assert.equal(before.squads.size, battle.squads.length);
    assert.equal(after.acts.size, 0);
    for (const { id, side } of battle.squads) {
      const [from, to] = [before.squads.get(id), after.squads.get(id)];
      assert.ok(from && to);
      assert.deepEqual([from.alpha, to.alpha], [0, 1]);
      assert.ok(side === "attacker" ? from.at.x <= to.at.x : from.at.x >= to.at.x, `${place}: ${id}`);
    }
  }
});

test("on other ground only the outer ways change", () => {
  const wide = fitted(scene, 9, 15);
  assert.equal(wide.cast.one?.at, -4);
  assert.equal(wide.cues[0]?.to, 15);
});

test("whoever looks at the watcher does so from every side, and what is held up stays in front", () => {
  const seen = roleAt(scene, "map", 0, () => 1000, -Math.PI / 2);
  assert.ok(Math.abs(seen.x + 1) < 0.001 && Math.abs(seen.near) < 0.001);
  assert.equal(seen.heading, -Math.PI / 2);
});

test("a scene comes once in ten battles on average, never two shortly after each other", () => {
  let waiting: Waiting = { left: 0, seen: [] };
  const gaps = Array.from({ length: 1000 }, (_, index) => {
    waiting = afterwards(waiting, "a", 8, (index + 0.5) / 1000);
    return waiting.left;
  });
  assert.deepEqual([Math.min(...gaps), Math.max(...gaps)], [5, 15]);
  assert.ok(Math.abs(gaps.reduce((sum, gap) => sum + gap, 0) / 1000 - 10) < 0.05);
});

test("what was kept is read again, and nonsense begins anew with an early first one", () => {
  assert.deepEqual(readWaiting('{"left":7,"seen":["deer"]}', 0), { left: 7, seen: ["deer"] });
  for (const text of [null, "", "[]", "{}", '{"left":"x"}'])
    assert.deepEqual([readWaiting(text, 0).left, readWaiting(text, 0.99).left], [1, 3]);
});

test("nobody who fights plays in the scene, and each scene comes once before one comes again", () => {
  const { preludes = [] } = arena.look.models;
  for (const fighting of [
    ["orcs", "dwarves"],
    ["necromancers", "humans"],
  ]) {
    let waiting: Waiting = { left: 0, seen: [] };
    const ids = Array.from({ length: 12 }, () => {
      const next = fitting(preludes, waiting, fighting, 0.4);
      assert.ok(next && Object.values(next.cast).every(({ faction }) => !fighting.includes(faction ?? "")));
      waiting = afterwards(waiting, next.id, preludes.length, 0);
      return next.id;
    });
    const many = new Set(ids).size;
    assert.equal(new Set(ids.slice(0, many)).size, many);
    assert.ok(many >= 4);
    assert.ok(ids.every((id, index) => id !== ids[index + 1]));
  }
});
