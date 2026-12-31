// A story told in battles (GAME_DESIGN §6). The voyage of `mini`: two chapters one after the other, then one of two.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { BattleState } from "../../src/core/battle/state.ts";
import {
  type CampaignState,
  canPlay,
  chapterOf,
  companyOf,
  easier,
  endingOf,
  findCampaign,
  fireTalk,
  hear,
  nowIn,
  readCampaign,
  reconsider,
  riseTo,
  startCampaign,
  talkNow,
  tallyOf,
} from "../../src/core/campaign.ts";
import { absentIn, afterChapter, chapterBattle, remarkIn } from "../../src/core/campaignBattle.ts";
import type { CampaignDef, ChapterDef, TalkDef } from "../../src/story/campaign.ts";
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

test("a chapter that is won cannot be played again, and neither can one that has not come yet", () => {
  assert.ok(canPlay(def, start, "dock"));
  assert.ok(!canPlay(def, start, "lock"));
  const won = { ...start, done: ["dock"] };
  assert.ok(!canPlay(def, won, "dock"));
  assert.ok(canPlay(def, won, "lock"));
  assert.ok(!canPlay(def, won, null));
});

test("whoever has fallen says nothing any more, and nobody greets help that does not come", () => {
  const { game, called } = chapterBattle(mini, def, { ...start, done: ["dock"] }, chapter("lock"));
  const { battle } = game;
  assert.ok(battle);
  const at = { battle, called, helped: false };
  assert.equal(remarkIn(chapter("lock"), 2, at), 0);
  assert.equal(remarkIn(chapter("lock"), 3, at), null);
  const squads = battle.squads.map((one) => (called.get(one.id) === "ada" ? { ...one, health: 0 } : one));
  assert.equal(remarkIn(chapter("lock"), 2, { ...at, battle: { ...battle, squads } }), null);
  // Somebody who is not in the battle can always say something
  assert.equal(remarkIn({ remarks: [{ round: 2, who: "cyd" }] }, 2, at), 0);
  const greeting = { remarks: [{ round: 2, who: "ada", helped: true as const }] };
  assert.equal(remarkIn(greeting, 2, at), null);
  assert.equal(remarkIn(greeting, 2, { ...at, helped: true }), 0);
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

// The same voyage with a longer second act and a third one, for everything that depends on what was done before
const visit = (id: string): ChapterDef => ({ ...chapter("comet"), id });
const ending: TalkDef = {
  lines: [{ who: "ada" }],
  choice: {
    ...{ id: "end", options: ["home", "stay"] },
    needs: {
      stay: { least: 2, of: ["comet", "moon", "sun"].map((id) => ({ choice: `deal-${id}`, is: "yes" })) },
    },
  },
};
const dealing = (id: string): ChapterDef => ({
  ...visit(id),
  after: { lines: [{ who: "cyd" }], choice: { id: `deal-${id}`, options: ["yes", "no"] } },
});
const welder = (column: number, row: number) => ({ unit: "welder", column, row });
const long: CampaignDef = {
  ...def,
  epilogue: "end",
  acts: [
    ...def.acts.slice(0, 1),
    {
      ...{ id: "stars", visits: 2, chapters: ["comet", "moon", "sun"].map(dealing) },
      turn: { after: 1, talk: { lines: [{ who: "ada" }] }, tallies: true },
    },
    {
      id: "home",
      chapters: [
        {
          ...visit("race"),
          before: {
            lines: [
              { who: "ada", when: { left: "comet" } },
              { who: "ada", when: { left: "sun" } },
              { who: "ada", when: { choice: "deal-moon", is: "yes" } },
            ],
          },
          instead: [
            { when: { left: "sun" }, defender: { faction: "violet", squads: [welder(4, 0)] } },
            { when: { left: "moon" }, defender: { faction: "violet", squads: [welder(4, 3)] } },
          ],
          allies: {
            round: 2,
            squads: [
              { unit: "medic", who: "dockhand", when: { choice: "deal-comet", is: "yes" } },
              { unit: "slinger", when: { choice: "deal-moon", is: "yes" } },
            ],
          },
        },
        {
          ...visit("dark"),
          after: ending,
          battle: {
            ...visit("dark").battle,
            defender: { faction: "amber", squads: [welder(4, 0), welder(4, 1), welder(4, 2), welder(4, 3)] },
          },
          tallied: { least: 2, every: 2 },
        },
      ],
    },
  ],
};
const longStart = startCampaign(long, { difficulty: "normal", seed: 7 });
const inLong = (id: string) => chapterOf(long, id) ?? assert.fail();
/** Every chapter won and every conversation held, always with this answer. */
function through(ids: readonly string[], answer = "yes", from = longStart, routed = 1): CampaignState {
  let state = from;
  for (const id of ids) {
    const battle = chapterBattle(mini, long, state, inLong(id)).game.battle ?? assert.fail();
    let left = routed;
    const squads = battle.squads.map((squad) =>
      squad.side === "defender" && left-- > 0 ? { ...squad, health: 0 } : squad,
    );
    state = afterChapter(mini, long, state, inLong(id), { ...battle, squads, winner: "attacker" });
    for (let talk = talkNow(long, state); talk; talk = talkNow(long, state))
      state = hear(state, talk, talk.choice?.options.includes(answer) ? answer : talk.choice?.options[0]);
  }
  return state;
}

test("an act has a turning point, whichever chapters came before it", () => {
  const before = through(["dock", "lock"]);
  const battle = chapterBattle(mini, long, before, inLong("sun")).game.battle ?? assert.fail();
  const won = afterChapter(mini, long, before, inLong("sun"), { ...battle, winner: "attacker" });
  const first = talkNow(long, won) ?? assert.fail();
  assert.equal(first.id, "sun.after", "first about the battle itself");
  const turn = talkNow(long, hear(won, first, "no")) ?? assert.fail();
  assert.equal(turn.id, "stars.turn");
  assert.equal(talkNow(long, hear(hear(won, first, "no"), turn)), null);
  assert.equal(through(["dock", "lock", "sun", "moon"]).heard.filter((id) => id === "stars.turn").length, 1);
});

test("whoever is routed counts from the turning point on, and only in a victory", () => {
  const turned = through(["dock", "lock", "sun"]);
  assert.equal(turned.tally, 0, "nobody knew by then");
  assert.equal(tallyOf(long, through(["dock", "lock"])), null, "nothing to be told yet");
  assert.equal(tallyOf(long, turned), 0);
  const later = through(["moon"], "yes", turned);
  assert.equal(later.tally, 1);
  const { game } = chapterBattle(mini, long, later, inLong("race"));
  const lost = { ...(game.battle ?? assert.fail()), winner: "defender" as const };
  assert.equal(afterChapter(mini, long, later, inLong("race"), lost).tally, 1);
  // Whoever was called during the battle was dead before
  const more = { ...lost, winner: "attacker" as const };
  const called = {
    ...(more.squads.at(-1) ?? assert.fail()),
    id: "d1x",
    side: "defender" as const,
    health: 0,
  };
  const after = afterChapter(mini, long, later, inLong("race"), {
    ...more,
    squads: [...more.squads, called],
  });
  assert.equal(after.tally, 1);
});

test("the more were routed, the more wait at the end, but never fewer than the chapter says", () => {
  const enemies = (tally: number) =>
    chapterBattle(mini, long, { ...longStart, tally }, inLong("dark")).game.battle?.squads.filter(
      ({ side }) => side === "defender",
    ).length;
  assert.deepEqual([0, 4, 6, 7, 8, 19].map(enemies), [2, 2, 3, 3, 4, 4]);
});

test("the enemy depends on which chapter was left out, and so do the lines", () => {
  const state = through(["dock", "lock", "comet", "moon"]);
  const { game } = chapterBattle(mini, long, state, inLong("race"));
  assert.equal(game.battle?.sides.defender, "violet");
  assert.deepEqual(game.controllers, { strays: "human", violet: "ai" });
  assert.deepEqual(
    talkNow(long, state, "race")?.lines.map(({ text }) => text),
    [2, 3],
  );
  // Nothing fits: as the battle itself says
  const other = through(["dock", "lock", "sun", "moon"], "no");
  assert.equal(chapterBattle(mini, long, other, inLong("race")).game.battle?.sides.defender, "amber");
  assert.deepEqual(
    talkNow(long, other, "race")?.lines.map(({ text }) => text),
    [1],
  );
});

test("friends come later, if they were won over", () => {
  const { game, called } = chapterBattle(
    mini,
    long,
    through(["dock", "lock", "comet", "sun"]),
    inLong("race"),
  );
  const { reserves } = game.battle ?? assert.fail();
  assert.deepEqual(
    reserves?.squads.map(({ id, side, unit }) => [id, side, unit]),
    [["a2", "attacker", "medic"]],
  );
  assert.equal(reserves?.from, 2);
  assert.equal(called.get("a2"), "dockhand");
  const alone = through(["dock", "lock", "comet", "sun"], "no");
  assert.equal(chapterBattle(mini, long, alone, inLong("race")).game.battle?.reserves, null);
});

test("with every chapter of an act the enemies of the next one are more", () => {
  const grown = { ...inLong("sun"), more: [welder(4, 3), welder(4, 4), welder(4, 2)] };
  const count = (state: CampaignState) =>
    chapterBattle(mini, long, state, grown).game.battle?.squads.filter(({ side }) => side === "defender")
      .length;
  assert.equal(count(through(["dock", "lock"])), 1);
  assert.equal(count(through(["dock", "lock", "moon"])), 2);
});

test("an answer can need friends, and is closed without them", () => {
  const all = ["dock", "lock", "comet", "sun", "race", "dark"];
  const last = (answer: string) => {
    const state = through(all.slice(0, -1), answer);
    const battle = chapterBattle(mini, long, state, inLong("dark")).game.battle ?? assert.fail();
    return afterChapter(mini, long, state, inLong("dark"), { ...battle, winner: "attacker" });
  };
  const open = talkNow(long, last("yes")) ?? assert.fail();
  assert.deepEqual(open.closed, []);
  assert.equal(hear(last("yes"), open, "stay").choices.end, "stay");
  const closed = talkNow(long, last("no")) ?? assert.fail();
  assert.deepEqual(closed.closed, ["stay"]);
  assert.throws(() => hear(last("no"), closed, "stay"));
  assert.equal(hear(last("no"), closed, "home").choices.end, "home");
});

test("a state from before there was a tally is read as well", () => {
  const { tally: _, ...old } = through(["dock"]);
  assert.equal(readCampaign(mini, long, old)?.tally, 0);
});

test("a story ends as was chosen, and that can be thought over", () => {
  const all = ["dock", "lock", "comet", "sun", "race", "dark"];
  assert.equal(endingOf(long, through(all.slice(0, -1))), null, "not before the last battle");
  const over = through(all, "stay", through(all.slice(0, -1)));
  assert.equal(nowIn(long, over), null);
  assert.equal(endingOf(long, over), "stay");
  const again = reconsider(long, over);
  assert.equal(endingOf(long, again), null);
  assert.equal(talkNow(long, again)?.id, "dark.after");
  assert.deepEqual(again.done, over.done);
  assert.equal(endingOf(def, over), null, "a story without an epilogue");
});
