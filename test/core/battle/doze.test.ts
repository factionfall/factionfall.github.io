// Sleepers (GAME_DESIGN §6). Those of `mini`: one blow within 2 hexes makes the alarm red, the next one sets it off with 9 and fire.
import assert from "node:assert/strict";
import { test } from "node:test";
import { blowsUntil, breathAt, breathHarm } from "../../../src/core/battle/doze.ts";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { BattleEvent, Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { beatsOf } from "../../../src/view/beats.ts";
import { at, battleOf, type Ground, play, rules } from "../../fixtures/battle.ts";

const deck: Ground = {
  rules,
  board: readMap({
    id: "deck",
    legend: { d: "deck" },
    rows: Array.from({ length: 5 }, () => Array(12).fill("d0").join(" ")),
  }),
  attacker: "amber",
  defender: "violet",
};
const key = (column: number, row = 2) => hexKey(fromOffset(column, row));
const blow: Command = { type: "attack", squad: "a1", target: "d1" };
type Placed = Parameters<typeof at>;

function around(
  thing: string,
  own: readonly Placed[],
  foes: readonly Placed[],
  change: Parameters<typeof battleOf>[2] = {},
): GameState & { readonly battle: BattleState } {
  const state = battleOf(
    own.map((one) => at(...one)),
    foes.map((one) => at(...one)),
    change,
    deck,
  );
  assert.ok(state.battle);
  return { ...state, battle: { ...state.battle, obstacles: { [key(5)]: thing }, active: "a1" } };
}
const types = (events: readonly BattleEvent[]) => events.map(({ type }) => type);

test("a blow near it disturbs it, one further away does not", () => {
  const near = play(around("alarm", [["welder", 8, 2]], [["welder", 7, 2]]), blow);
  assert.equal(near.battle.obstacles[key(5)], "alarm-red");
  const stirred = near.events.find((event) => event.type === "sleeperStirred");
  assert.deepEqual(stirred?.hexes, []);
  const far = play(around("alarm", [["welder", 9, 2]], [["welder", 8, 2]]), blow);
  // The answer to it hits somebody further away still
  assert.equal(far.battle.obstacles[key(5)], "alarm");
});

test("however many it hits, a turn is one noise", () => {
  const { events } = play(around("alarm", [["welder", 6, 2]], [["welder", 7, 2]]), blow);
  assert.ok(events.filter(({ type }) => type === "squadHit").length > 1, "with the answer");
  assert.equal(events.filter(({ type }) => type === "sleeperStirred").length, 1);
});

test("at last it wakes up, hits friend and foe around it, sets the ground on fire and sleeps again", () => {
  const start = around(
    "alarm-red",
    [
      ["slinger", 9, 2],
      ["welder", 4, 2],
      ["welder", 1, 2],
    ],
    [["welder", 7, 2]],
  );
  const { battle, events } = play(start, blow);
  assert.equal(battle.obstacles[key(5)], "alarm");
  const breath = events.find((event) => event.type === "sleeperStirred");
  assert.ok(breath && breath.hexes.length === 18);
  const harmed = events.flatMap((event) =>
    event.type === "squadHarmed" && event.by === "alarm-red" ? [event.squad] : [],
  );
  assert.deepEqual(harmed.sort(), ["a2", "d1"]);
  assert.equal(findSquad(battle, "a2")?.health, 20 - (9 - 3));
  assert.equal(findSquad(battle, "a1")?.health, findSquad(start.battle, "a1")?.health);
  assert.ok(battle.fires[key(4)] && !battle.fires[key(5)] && !battle.fires[key(8)]);
});

test("nobody is woken by the blow that decides the battle", () => {
  const start = around("alarm-red", [["welder", 6, 2]], [["welder", 7, 2]], { d1: { health: 1 } });
  const { battle, events } = play(start, blow);
  assert.equal(battle.winner, "attacker");
  assert.ok(!types(events).includes("sleeperStirred"));
});

test("everybody can see how many blows are left, and where it reaches", () => {
  assert.equal(blowsUntil(rules, "alarm"), 2);
  assert.equal(blowsUntil(rules, "alarm-red"), 1);
  const calm = around("alarm", [["welder", 1, 2]], [["welder", 7, 2]]).battle;
  assert.deepEqual(breathAt(rules, calm), []);
  const red = around("alarm-red", [["welder", 1, 2]], [["welder", 7, 2]]).battle;
  assert.ok(breathAt(rules, red).some((hex) => hexKey(hex) === key(7)));
  const [own, foe] = [findSquad(red, "a1"), findSquad(red, "d1")];
  assert.ok(own && foe);
  assert.equal(breathHarm(rules, red, own), 0);
  assert.equal(breathHarm(rules, red, foe), 9 - 3);
});

test("the display knows from the events alone what has happened, and shows the breath as one blow", () => {
  for (const thing of ["alarm", "alarm-red"]) {
    const start = around(thing, [["welder", 6, 2]], [["welder", 7, 2]]);
    const { battle, events } = play(start, blow);
    const shown = events.reduce(afterEvent, start.battle);
    assert.deepEqual(shown.obstacles, battle.obstacles);
    assert.deepEqual(shown.fires, battle.fires);
    assert.deepEqual(
      shown.squads.map(({ health }) => health),
      battle.squads.map(({ health }) => health),
    );
  }
  const start = around("alarm-red", [["slinger", 9, 2]], [["welder", 7, 2]]);
  const beats = beatsOf(start.battle, play(start, blow).events);
  const breath = beats.find(({ events: [lead] }) => lead?.type === "sleeperStirred");
  assert.ok(breath?.events.some(({ type }) => type === "squadHarmed"));
});
