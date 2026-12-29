// Dams (GAME_DESIGN §6). Of `mini`: the valve holds the water back, the gutter is dry and becomes a belt, which carries two hexes to the
// east. The bed lies in row 2 from column 2 to 5.
import assert from "node:assert/strict";
import { test } from "node:test";
import { type BattleState, findSquad } from "../../../src/core/battle/state.ts";
import type { Command } from "../../../src/core/commands.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { readMap } from "../../../src/core/map.ts";
import type { GameState } from "../../../src/core/state.ts";
import { afterEvent } from "../../../src/view/after.ts";
import { at, battleOf, type Ground, play, refusal, rules } from "../../fixtures/battle.ts";

const bed = (row: string): Ground => ({
  rules,
  board: readMap({
    id: "bed",
    legend: { d: "deck", g: "gutter", s: "shaft" },
    rows: ["d0 d0 d0 d0 d0 d0 d0 d0 d0", "d0 d0 d0 d0 d0 d0 d0 d0 d0", row, "d0 d0 d0 d0 d0 d0 d0 d0 d0"],
  }),
  attacker: "amber",
  defender: "violet",
});
const DRY = bed("d0 d0 g0 g0 g0 g0 d0 d0 d0");
const key = (column: number, row: number) => hexKey(fromOffset(column, row));
const breach: Command = { type: "hitObstacle", squad: "a1", target: fromOffset(1, 0) };

function scene(start: GameState, more: Partial<BattleState> = {}): GameState {
  assert.ok(start.battle);
  const obstacles = { [key(1, 0)]: "valve", ...more.obstacles };
  return { ...start, battle: { ...start.battle, ...more, obstacles } };
}

/** What the display makes of the events has to be what has happened. */
function checked(start: GameState, command = breach) {
  assert.ok(start.battle);
  const { battle, events } = play(start, command);
  const shown = events.reduce(afterEvent, start.battle);
  const { board, obstacles, fires } = battle;
  assert.deepEqual([shown.board, shown.obstacles, shown.fires], [board, obstacles, fires]);
  const places = ({ squads }: BattleState) => squads.map(({ hex, health }) => [hexKey(hex), health]);
  assert.deepEqual(places(shown), places(battle));
  return { battle, types: events.map(({ type }) => type) };
}
const terrains = ({ board }: BattleState, terrain: string) =>
  Object.values(board).filter((field) => field.terrain === terrain).length;

test("the water comes and takes along whoever stands in the bed, the foremost first", () => {
  const start = battleOf([at("welder", 0, 0)], [at("welder", 4, 2), at("welder", 5, 2)], {}, DRY);
  const { battle } = checked(scene(start));
  assert.equal(terrains(battle, "gutter"), 0);
  assert.equal(terrains(battle, "belt"), 4);
  assert.deepEqual(findSquad(battle, "d2")?.hex, fromOffset(7, 2));
  assert.deepEqual(findSquad(battle, "d1")?.hex, fromOffset(6, 2));
  assert.deepEqual(battle.obstacles, {});
});

test("over the edge at its end they are lost", () => {
  const ground = bed("d0 d0 g0 g0 g0 g0 s0 d0 d0");
  const start = battleOf([at("welder", 0, 0)], [at("welder", 5, 2), at("welder", 8, 0)], {}, ground);
  assert.equal(findSquad(checked(scene(start)).battle, "d1")?.health, 0);
});

test("the other dams go with it, and fire in the bed is out", () => {
  const start = battleOf([at("welder", 0, 0)], [at("welder", 8, 3)], {}, DRY);
  const { battle, types } = checked(
    scene(start, {
      obstacles: { [key(7, 0)]: "valve" },
      fires: { [key(3, 2)]: { harm: 3, until: 9 }, [key(0, 3)]: { harm: 3, until: 9 } },
    }),
  );
  assert.deepEqual(battle.obstacles, {});
  assert.deepEqual(Object.keys(battle.fires), [key(0, 3)]);
  assert.equal(types.filter((type) => type === "obstacleBroken").length, 2);
});

test("a blast breaks it as well", () => {
  const start = battleOf([at("slinger", 0, 3)], [at("welder", 8, 3)], {}, DRY);
  const { battle } = checked(scene(start, { obstacles: { [key(2, 1)]: "drum", [key(2, 0)]: "valve" } }), {
    ...breach,
    target: fromOffset(2, 1),
  });
  assert.equal(terrains(battle, "belt"), 4);
});

test("whoever breaks it while standing in the bed is taken along only once, at the end of the turn", () => {
  const start = battleOf([at("welder", 2, 2)], [at("welder", 8, 3)], {}, DRY);
  const { battle, types } = checked(scene(start, { obstacles: { [key(2, 1)]: "valve" } }), {
    ...breach,
    target: fromOffset(2, 1),
  });
  assert.deepEqual(findSquad(battle, "a1")?.hex, fromOffset(4, 2));
  assert.equal(types.filter((type) => type === "squadCarried").length, 1);
});

test("without a dry bed nobody breaks it, and nobody does from afar", () => {
  const wet = battleOf([at("welder", 0, 0)], [at("welder", 8, 3)], {}, bed("d0 d0 d0 d0 d0 d0 d0 d0 d0"));
  assert.equal(refusal(scene(wet), breach), "noEffect");
  const far = battleOf([at("slinger", 3, 0)], [at("welder", 8, 3)], {}, DRY);
  assert.equal(refusal(scene(far), breach), "outOfRange");
});
