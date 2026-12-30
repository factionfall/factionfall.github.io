// Puzzles that people build and pass on (GAME_DESIGN §6), with the ladder of `mini`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { applyBattle, legalBattleCommands } from "../../src/core/battle/apply.ts";
import { puzzleCode, readPuzzle } from "../../src/core/puzzleCode.ts";
import {
  clearAt,
  draftGame,
  draftOf,
  emptyDraft,
  isPlayable,
  MOST,
  type PuzzleDraft,
  putObstacle,
  putSquad,
  raise,
  setGround,
  withFaction,
} from "../../src/core/puzzleDraft.ts";
import type { LadderDef } from "../../src/story/types.ts";
import mini from "../fixtures/stories/mini/story.ts";

const def: LadderDef = mini.ladders?.[0] ?? assert.fail();
const [own = "", other = ""] = Object.keys(def.armies);
const [fighter = "", second = ""] = def.armies[own] ?? [];
const [foe = ""] = def.armies[other] ?? [];
const blocked = mini.terrain.find(({ moveCost }) => moveCost === null)?.id ?? assert.fail();
const thing = mini.obstacles?.[0]?.id ?? assert.fail();

const put = (draft: PuzzleDraft, side: "attacker" | "defender", unit: string, at: number, health = 999) =>
  putSquad(mini, draft, side, { unit, at, health }) ?? assert.fail();
const small = () => put(put(emptyDraft(mini, def), "attacker", fighter, 9), "defender", foe, 10, 1);

test("a built puzzle can be played and won in one round", () => {
  assert.equal(isPlayable(emptyDraft(mini, def)), false);
  assert.equal(isPlayable(small()), true);
  const { battle } = draftGame(mini, small());
  assert.ok(battle);
  assert.deepEqual([battle.deadline, battle.luck, battle.active], [1, 0, "a1"]);
  const blow = legalBattleCommands(mini, battle).find(({ type }) => type === "attack");
  assert.ok(blow);
  const after = applyBattle(mini, battle, blow);
  assert.ok(after.ok);
  assert.equal(after.battle.winner, "attacker");
});

test("a puzzle with a task is no pattern: what is built is always about routing everybody", () => {
  const legend = { a: mini.terrain.find(({ moveCost }) => moveCost !== null)?.id ?? assert.fail() };
  const map = { id: "drawn", legend, rows: Array(6).fill(Array(8).fill("a0").join(" ")) };
  const rules = { ...mini, maps: [...mini.maps, map] };
  const side = (faction: string, unit: string, column: number) => ({
    ...{ faction, squads: [{ unit, column, row: 0 }] },
  });
  const battle = {
    ...{ id: "one", map: "drawn", puzzle: true as const },
    ...{ attacker: side(own, fighter, 1), defender: side(other, foe, 3) },
  };
  assert.ok(draftOf(rules, def, battle));
  const task = { kind: "raze", side: "attacker", at: [{ column: 5, row: 0 }] } as const;
  assert.equal(draftOf(rules, def, { ...battle, task }), null);
});

test("whatever cannot stand somewhere goes, and two never share a place", () => {
  const sunk = setGround(mini, small(), 9, blocked);
  assert.equal(sunk.sides.attacker.squads.length, 0);
  const swapped = putObstacle(mini, small(), 10, thing);
  assert.equal(swapped.sides.defender.squads.length, 0);
  assert.equal(put(swapped, "attacker", fighter, 10).obstacles[10], undefined);
  assert.deepEqual(clearAt(swapped, 10).obstacles, {});
  assert.equal(raise(raise(raise(raise(small(), 3), 3), 3), 3).fields[3]?.height, 0);
});

test("a side is full at some point, but one can always be replaced", () => {
  let draft = emptyDraft(mini, def);
  for (let at = 0; at < MOST.attacker; at++) draft = put(draft, "attacker", fighter, at);
  assert.equal(putSquad(mini, draft, "attacker", { unit: fighter, at: 20, health: 1 }), null);
  assert.equal(put(draft, "attacker", second, 0).sides.attacker.squads.length, MOST.attacker);
});

test("another faction takes over the roles, and the two never are the same", () => {
  const { attacker, defender } = withFaction(mini, def, small(), "attacker", other).sides;
  assert.deepEqual([attacker.faction, defender.faction], [other, own]);
  assert.equal(attacker.squads[0]?.unit, foe);
  assert.deepEqual([defender.squads[0]?.unit, defender.squads[0]?.health], [fighter, 1]);
});

test("the code says everything and survives an address", () => {
  const draft = putObstacle(mini, raise(setGround(mini, small(), 30, blocked), 4), 12, thing);
  const code = puzzleCode(mini, draft);
  assert.deepEqual(readPuzzle(mini, def, code), { draft, same: true });
  // Nothing in it has to be written in another way there
  assert.equal(new URLSearchParams({ code }).toString(), `code=${code}`);
  const empty = emptyDraft(mini, def);
  assert.deepEqual(readPuzzle(mini, def, puzzleCode(mini, empty))?.draft, empty);
});

test("a code from another version says so, and nonsense is refused", () => {
  const code = puzzleCode(mini, small());
  const stronger = {
    ...mini,
    units: mini.units.map((unit) => (unit.id === fighter ? { ...unit, attack: unit.attack + 1 } : unit)),
  };
  assert.equal(readPuzzle(stronger, def, code)?.same, false);
  const parts = code.split(".");
  const changed = (index: number, text: string) => parts.with(index, text).join(".");
  for (const broken of [
    ...["", "1", "...", "x".repeat(9999), code.slice(3), `${code}.1`],
    ...[changed(0, "2"), changed(1, "9deck"), changed(1, "0nowhere"), changed(2, "aaa"), changed(3, "99-x")],
    ...[changed(4, other), changed(4, "constructor"), changed(5, `9--${fighter}_9--${fighter}`)],
    ...[changed(5, `9-0-${fighter}`), changed(5, `9-1e1-${fighter}`), changed(5, `09--${fighter}`)],
    ...[changed(5, `10--${fighter}`), changed(5, "9--nobody"), changed(5, `99--${fighter}`)],
  ])
    assert.equal(readPuzzle(mini, def, broken), null, broken.slice(0, 80));
});
