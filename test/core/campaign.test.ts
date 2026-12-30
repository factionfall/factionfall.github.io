// A story told in battles (GAME_DESIGN §6). The voyage of `mini`: two chapters one after the other, then one of two.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { BattleState } from "../../src/core/battle/state.ts";
import {
  absentIn,
  afterChapter,
  type CampaignState,
  chapterBattle,
  chapterOf,
  companyOf,
  easier,
  findCampaign,
  fireTalk,
  hear,
  nowIn,
  readCampaign,
  riseTo,
  startCampaign,
  talkNow,
} from "../../src/core/campaign.ts";
import mini from "../fixtures/stories/mini/story.ts";

const def = findCampaign(mini, "voyage") ?? assert.fail();
const start = startCampaign(def, { difficulty: "normal", seed: 7 });
const chapter = (id: string) => chapterOf(def, id) ?? assert.fail();
const openIn = (state: CampaignState) => nowIn(def, state)?.open.map(({ id }) => id);

/** The state after that chapter. `fallen`: squads that did not get to its end. */
function after(state: CampaignState, id: string, fallen: readonly string[] = [], won = true): CampaignState {
  const { battle } = chapterBattle(mini, def, state, chapter(id)).game;
  assert.ok(battle);
  const squads = battle.squads.map((squad) => (fallen.includes(squad.id) ? { ...squad, health: 0 } : squad));
  const over: BattleState = { ...battle, squads, winner: won ? "attacker" : "defender" };
  return afterChapter(mini, def, state, chapter(id), over);
}

test("chapters come one after the other, or so many of them in any order", () => {
  assert.deepEqual(openIn(start), ["dock"]);
  const first = after(start, "dock");
  assert.deepEqual(openIn(first), ["lock"]);
  const second = after(first, "lock");
  assert.deepEqual(nowIn(def, second)?.act, "stars");
  assert.deepEqual(openIn(second), ["comet", "moon"]);
  assert.equal(nowIn(def, after(second, "moon")), null);
});

test("a defeat leads to another go that is not the same battle", () => {
  const again = after(start, "dock", [], false);
  assert.deepEqual(openIn(again), ["dock"]);
  assert.equal(again.lost, 1);
  const randomOf = (state: CampaignState) => chapterBattle(mini, def, state, chapter("dock")).game.random;
  assert.notDeepEqual(randomOf(again), randomOf(start));
  assert.deepEqual(randomOf(start), randomOf(start));
  assert.equal(after(again, "dock").lost, 0);
  assert.equal(easier(start), "easy");
  assert.equal(easier({ difficulty: "easy" }), null);
});

test("squads have the names of the people they are, and the company its own colours", () => {
  const { game, called } = chapterBattle(mini, def, start, chapter("dock"));
  assert.deepEqual(
    [...called],
    [
      ["a1", "ada"],
      ["a2", "ben"],
      ["d1", "dockhand"],
    ],
  );
  assert.deepEqual(game.controllers, { strays: "human", violet: "ai" });
});

test("whoever fell in a victory misses one battle, unless they are needed or too few are left", () => {
  const hurt = after(start, "dock", ["a1", "a2", "a3", "d1"]);
  assert.deepEqual(hurt.hurt, ["ada", "ben"], "nobody else is of the company");
  assert.deepEqual(absentIn(hurt, chapter("lock")), ["ben"]);
  const { game, called } = chapterBattle(mini, def, hurt, chapter("lock"));
  assert.equal(game.battle?.squads.filter(({ side }) => side === "attacker").length, 3);
  assert.equal(called.get("a3"), "ada");
  assert.deepEqual(game.battle?.task?.kind === "escort" && game.battle.task.squad, "a3");
  // Only one of four would be left
  const alone = { ...chapter("lock"), battle: { ...chapter("dock").battle } };
  const few = { ...alone.battle.attacker, squads: alone.battle.attacker.squads.slice(0, 3) };
  const small = { ...alone, needs: [], battle: { ...alone.battle, attacker: few } };
  assert.deepEqual(absentIn(hurt, small), []);
  assert.deepEqual(after(hurt, "lock").hurt, [], "they are well again");
});

test("a conversation is held once, and what was chosen in it decides later lines", () => {
  const before = talkNow(def, start, "dock");
  assert.deepEqual(before?.lines, [
    { who: null, text: 1 },
    { who: "ada", text: 2 },
  ]);
  assert.equal(talkNow(def, start), null, "not before somebody wants to fight");
  assert.equal(talkNow(def, hear(start, before ?? assert.fail()), "dock"), null);
  const won = after(start, "dock");
  const talk = talkNow(def, won, "lock") ?? assert.fail();
  assert.equal(talk.id, "dock.after", "first about the last battle");
  assert.throws(() => hear(won, talk));
  assert.throws(() => hear(won, talk, "flee"));
  const linesAfter = (chosen: string) =>
    talkNow(def, hear(won, talk, chosen), "lock")?.lines.map(({ text }) => text);
  assert.deepEqual(linesAfter("spare"), [1, 2]);
  assert.deepEqual(linesAfter("chase"), [2]);
});

test("at the fire somebody tells something once, for whoever asks", () => {
  assert.equal(fireTalk(def, start), null);
  const won = after(start, "dock");
  const told = fireTalk(def, won) ?? assert.fail();
  assert.equal(told.id, "dock.fire");
  assert.notEqual(talkNow(def, won)?.id, told.id);
  assert.equal(fireTalk(def, hear(won, told)), null);
});

test("people join, and rise once for each chapter that lets them", () => {
  const names = (state: CampaignState) => companyOf(mini, def, state).map(({ person }) => person.id);
  assert.deepEqual(names(start), ["ada", "ben"]);
  const won = after(start, "dock");
  assert.deepEqual(names(after(won, "lock")), ["ada", "ben", "cyd"]);
  assert.throws(() => riseTo(mini, def, start, "ada", "launcher"));
  assert.deepEqual(
    companyOf(mini, def, won).map(({ rises }) => rises),
    [["launcher"], []],
  );
  const risen = riseTo(mini, def, won, "ada", "launcher");
  assert.deepEqual(companyOf(mini, def, risen)[0]?.rises, []);
  const { battle } = chapterBattle(mini, def, risen, chapter("lock")).game;
  assert.equal(battle?.squads.find(({ id }) => id === "a4")?.unit, "launcher");
});

test("what comes from storage is taken as far as it can be true", () => {
  const won = after(start, "dock", ["a2"]);
  const talk = talkNow(def, won) ?? assert.fail();
  const state = riseTo(mini, def, hear(won, talk, "spare"), "ada", "launcher");
  const stored = (more: object = {}) =>
    readCampaign(mini, def, JSON.parse(JSON.stringify({ ...state, ...more })));
  assert.deepEqual(stored(), state);
  for (const wrong of [{ campaign: "other" }, { seed: -1 }, { difficulty: "none" }])
    assert.equal(stored(wrong), null);
  assert.equal(readCampaign(mini, def, null), null);
  assert.deepEqual(stored({ done: ["moon", "dock", "dock", 3] })?.done, ["dock"]);
  assert.deepEqual(stored({ forms: { ada: ["slinger"], nobody: ["launcher"] } })?.forms, {});
  assert.deepEqual(stored({ hurt: "ben", heard: null, choices: { mercy: 1 } })?.hurt, []);
});
