// Darkened hexes (GAME_DESIGN §6): whoever stands there reaches only their neighbours, friend or foe, until it is over.
import assert from "node:assert/strict";
import { test } from "node:test";
import { distancesOf } from "../../../src/ai/battle/distances.ts";
import { apply, legalCommands } from "../../../src/core/apply.ts";
import { reachOf } from "../../../src/core/battle/reach.ts";
import type { Squad } from "../../../src/core/battle/state.ts";
import { type BattleEvent, battleEvents, type Command } from "../../../src/core/commands.ts";
import { distance, fromOffset, hexKey } from "../../../src/core/hex.ts";
import { moveCostOf } from "../../../src/core/rules.ts";
import type { GameState } from "../../../src/core/state.ts";
import type { UnitDef } from "../../../src/story/types.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, board, rules as mini } from "../../fixtures/battle.ts";

const plain = { health: 40, attack: 10, armour: 0, speed: 1, initiative: 9, range: 1 };
const units: UnitDef[] = [
  { ...plain, id: "veil", abilities: [{ use: "darken", range: 4, radius: 1, rounds: 1, reload: 2 }] },
  { ...plain, id: "bow", range: 4, initiative: 5, abilities: [{ use: "heal", range: 4, amount: 5 }] },
];
const rules = { ...mini, units: [...mini.units, ...units] };
const ground = { rules, board, attacker: "amber", defender: "violet" };
type Places = Parameters<typeof battleOf>[0];
const battle = (own: Places, foes: Places, change: Readonly<Record<string, Partial<Squad>>> = {}) =>
  battleOf(own, foes, change, ground);
const darken = (column: number, row: number): Command => ({
  ...{ type: "useAbility", squad: "a1", ability: 0, target: fromOffset(column, row) },
});
const end = (squad: string): Command => ({ type: "endTurn", squad });
function run(start: GameState, ...commands: readonly Command[]) {
  let [state, events]: [GameState, readonly BattleEvent[]] = [start, []];
  for (const command of commands) {
    const result = apply(rules, state, command);
    assert.ok(result.ok, result.ok ? "" : result.reason);
    [state, events] = [result.state, battleEvents(result.events)];
  }
  assert.ok(state.battle);
  return { state, events, battle: state.battle };
}
const uses = (state: GameState, faction: string, type: Command["type"]) =>
  legalCommands(rules, state, faction).filter((command) => command.type === type);
const start = battle([at("veil", 0, 2)], [at("bow", 4, 2), at("bow", 4, 4)], { d2: { health: 20 } });

test("whoever stands in the dark neither shoots nor heals further than one hex", () => {
  const open = run(start, end("a1"));
  assert.equal(uses(open.state, "violet", "attack").length, 1);
  assert.equal(uses(open.state, "violet", "useAbility").length, 1);
  const dark = run(start, darken(4, 2));
  assert.equal(dark.battle.active, "d1");
  assert.deepEqual(uses(dark.state, "violet", "attack"), []);
  assert.deepEqual(uses(dark.state, "violet", "useAbility"), []);
});

test("it covers the hexes around the target, for both sides, and shots into it are as before", () => {
  const { battle: dark, events } = run(start, darken(3, 2));
  const keys = Object.keys(dark.shades).sort();
  // Without the wall, where nobody could stand
  const around = [...board.values()].filter(
    ({ hex, terrain }) => distance(hex, fromOffset(3, 2)) <= 1 && moveCostOf(rules, "bow", terrain) !== null,
  );
  assert.deepEqual(keys, around.map(({ hex }) => hexKey(hex)).sort());
  assert.partialDeepStrictEqual(events[0], { type: "hexesDarkened", squad: "a1", until: 2 });
  const shot = run(battle([at("bow", 0, 2)], [at("bow", 4, 2)]));
  assert.ok(shot.state.battle);
  const shades = { [hexKey(fromOffset(4, 2))]: { until: 9 } };
  const into = { ...shot.state, battle: { ...shot.state.battle, shades } };
  assert.equal(uses(into, "amber", "attack").length, 1);
});

test("it lifts by itself, and the display sees the same", () => {
  const first = run(start, darken(4, 2));
  const later = run(first.state, end("d1"), end("d2"), end("a1"), end("d1"));
  assert.notDeepEqual(later.battle.shades, {});
  const over = run(later.state, end("d2"));
  assert.deepEqual(over.battle.shades, {});
  assert.ok(over.events.some(({ type }) => type === "darknessLifted"));
  assert.ok(start.battle);
  assert.deepEqual(first.events.reduce(afterEvent, start.battle).shades, first.battle.shades);
  assert.deepEqual(over.events.reduce(afterEvent, later.battle).shades, {});
});

test("nothing happens where it is dark for as long already", () => {
  const { state, battle: dark } = run(start, darken(4, 2));
  const squads = dark.squads.map((squad) => (squad.id === "a1" ? { ...squad, reload: [0] } : squad));
  const again = apply(rules, { ...state, battle: { ...dark, squads, active: "a1" } }, darken(4, 2));
  assert.equal(again.ok ? null : again.reason, "noEffect");
});

test("reach and the AI know about it", () => {
  const { battle: dark } = run(start, darken(4, 2));
  const [veil, bow] = ["a1", "d1"].map((id) => dark.squads.find((squad) => squad.id === id));
  assert.ok(start.battle && veil && bow);
  const hits = (state: typeof dark) =>
    reachOf(rules, state, bow).strikes.some((hex) => hexKey(hex) === hexKey(veil.hex));
  // It could take one step out of the middle, but it is dark there as well
  assert.deepEqual([hits(start.battle), hits(dark)], [true, false]);
  const way = (state: typeof dark) => {
    const distances = distancesOf(rules, state.board);
    return distances.on(state, "defender")("bow")(distances.numberOf(bow.hex), distances.numberOf(veil.hex));
  };
  assert.equal(way(start.battle), 0);
  assert.ok(way(dark) > 1);
});
