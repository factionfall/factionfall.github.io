// Announced blows (GAME_DESIGN §6). The hulk of `mini` (initiative 8, like the welder) gets one here: every other round, up to
// three hexes away, attack 9 on everybody up to one hex around the place.
import assert from "node:assert/strict";
import { test } from "node:test";
import { applyBattle } from "../../../src/core/battle/apply.ts";
import { omenHarm, omensOf } from "../../../src/core/battle/omen.ts";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { BattleCommand, BattleEvent } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import type { GameState } from "../../../src/core/state.ts";
import { at, battleOf, rules as mini } from "../../fixtures/battle.ts";

const omen = { reach: 3, radius: 1, attack: 9, every: 2 };
const rules = {
  ...mini,
  units: mini.units.map((unit) => (unit.id === "hulk" ? { ...unit, omen } : unit)),
};

function run(start: GameState | BattleState, ...commands: readonly BattleCommand[]) {
  let battle = "battle" in start ? start.battle : start;
  assert.ok(battle);
  const events: BattleEvent[] = [];
  for (const command of commands) {
    const result = applyBattle(rules, battle, command);
    assert.ok(result.ok, `${JSON.stringify(command)}: ${result.ok || result.reason}`);
    battle = result.battle;
    events.push(...result.events);
  }
  return { battle, events };
}
/** Everybody passes until it is the turn of `squad` in `round`. */
function until(start: GameState | BattleState, round: number, squad: string) {
  let { battle, events } = run(start);
  while (battle.round < round || battle.active !== squad) {
    const next = run(battle, { type: "endTurn", squad: battle.active });
    battle = next.battle;
    events = [...events, ...next.events];
    assert.ok(!battle.winner && battle.round <= round);
  }
  return { battle, events };
}
const health = (battle: BattleState, id: string) => findSquad(battle, id)?.health;
const kinds = (events: readonly BattleEvent[]) => events.map(({ type }) => type);
const start = () =>
  battleOf([at("welder", 2, 2), at("welder", 0, 4)], [at("hulk", 4, 2), at("welder", 4, 4)]);

test("aims at the nearest enemy when its turn is over, and strikes when the next one begins", () => {
  const aimed = until(start(), 2, "a1");
  const [seen] = omensOf(rules, aimed.battle);
  assert.equal(seen?.squad.id, "d1");
  assert.ok(seen.hexes.some((hex) => hexKey(hex) === hexKey(fromOffset(2, 2))));
  assert.equal(health(aimed.battle, "a1"), 20);
  const harm = omenHarm(rules, aimed.battle, findSquad(aimed.battle, "a1") ?? assert.fail());
  assert.ok(harm > 0);
  assert.equal(omenHarm(rules, aimed.battle, findSquad(aimed.battle, "a2") ?? assert.fail()), 0);

  const struck = until(aimed.battle, 2, "d1");
  const types = kinds(struck.events);
  const fell = types.indexOf("omenFell");
  assert.equal(types[fell + 1], "squadHit");
  assert.ok(types.indexOf("turnStarted", fell) > fell);
  assert.ok((health(struck.battle, "a1") ?? 0) < 20);
  assert.equal(health(struck.battle, "a2"), 20);
  assert.deepEqual(struck.battle.omens, []);
});

test("whoever has left is safe, and nothing follows them", () => {
  const { battle } = until(start(), 2, "a1");
  const left = run(battle, { type: "moveSquad", squad: "a1", to: fromOffset(0, 2) });
  assert.equal(omenHarm(rules, left.battle, findSquad(left.battle, "a1") ?? assert.fail()), 0);
  const { battle: after, events } = until(left.battle, 2, "d1");
  assert.equal(health(after, "a1"), 20);
  assert.ok(kinds(events).includes("omenFell"));
});

test("its own people are hit as well, but never the one who strikes", () => {
  const { battle } = until(start(), 2, "a1");
  const into = (id: string, column: number, row: number): BattleState => ({
    ...battle,
    squads: battle.squads.map((squad) =>
      squad.id === id ? { ...squad, hex: fromOffset(column, row) } : squad,
    ),
  });
  const friend = until(into("d2", 2, 3), 2, "d1").battle;
  assert.ok((health(friend, "d2") ?? 0) < 20);
  const self = until(into("d1", 2, 3), 2, "d1").battle;
  assert.equal(health(self, "d1"), 40);
});

test("only in every other round, only within reach, and not once it has fallen", () => {
  const aims = (events: readonly BattleEvent[]) => kinds(events).filter((type) => type === "omenSet").length;
  const first = until(start(), 2, "a1");
  assert.equal(aims(first.events), 1);
  assert.equal(aims(until(first.battle, 3, "a1").events), 0);
  assert.equal(aims(until(until(first.battle, 3, "a1").battle, 4, "a1").events), 1);

  const far = battleOf([at("welder", 0, 0)], [at("hulk", 4, 4)]);
  assert.equal(aims(until(far, 2, "a1").events), 0);

  const squads = first.battle.squads.map((squad) => (squad.id === "d1" ? { ...squad, health: 0 } : squad));
  const fallen = { ...first.battle, squads };
  assert.deepEqual(omensOf(rules, fallen), []);
  assert.ok(!kinds(until(fallen, 3, "a1").events).includes("omenFell"));
});
