import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate as settle } from "node:timers/promises";
import { gameNews, type News } from "../../src/platform/gameNews.ts";
import type { Answer, GameInfo } from "../../src/platform/server.ts";

const game = (id: string) => ({ id }) as GameInfo;
type Body = { readonly rev: number; readonly games: readonly GameInfo[] };

/** Answers from a list, and after that never again. */
function source(...answers: readonly Answer<Body>[]) {
  const asked: (number | undefined)[] = [];
  const pauses: number[] = [];
  const news = gameNews(
    (rev) => {
      const answer = answers[asked.length];
      asked.push(rev);
      return answer ? Promise.resolve(answer) : new Promise(() => {});
    },
    async (milliseconds) => {
      pauses.push(milliseconds);
      await settle();
    },
  );
  return { news, asked, pauses };
}
const ok = (rev: number, ...ids: string[]): Answer<Body> => ({
  ok: true,
  body: { rev, games: ids.map(game) },
});
const down: Answer<Body> = { ok: false, reason: "offline" };
const settled = async () => {
  for (let count = 0; count < 20; count++) await settle();
};

test("one question for everybody, and only changes are told", async () => {
  const { news, asked } = source(ok(1, "a"), ok(1, "a"), ok(2, "a", "b"));
  const [here, there]: [News[], News[]] = [[], []];
  news.watch((one) => here.push(one));
  news.watch((one) => there.push(one));
  await settled();
  assert.deepEqual(asked, [undefined, 1, 1, 2]);
  assert.deepEqual(
    here.map(({ games }) => games?.length),
    [1, 2],
  );
  assert.deepEqual(there, here);
  const late: News[] = [];
  news.watch((one) => late.push(one));
  assert.equal(late[0]?.games?.length, 2);
});

test("a server that is gone is asked less and less, and the games known stay", async () => {
  const { news, pauses } = source(ok(1, "a"), down, down, down, ok(1, "a"));
  const heard: News[] = [];
  news.watch((one) => heard.push(one));
  await settled();
  assert.deepEqual(pauses, [200, 1000, 2000, 4000, 200]);
  assert.deepEqual(
    heard.map(({ offline, games }) => [offline, games?.length]),
    [
      [false, 1],
      [true, 1],
      [false, 1],
    ],
  );
});

test("nobody asks when nobody listens", async () => {
  const { news, asked } = source(ok(1), ok(2), ok(3), ok(4));
  const stop = news.watch(() => stop());
  await settled();
  assert.equal(asked.length, 1);
});
