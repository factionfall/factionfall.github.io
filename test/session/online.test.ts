// Two browsers and a server between them that only keeps a log, as in server/.
import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate as settle } from "node:timers/promises";
import type { BattleCommand, Command } from "../../src/core/commands.ts";
import { createRng, nextRandom, seedRng } from "../../src/core/rng.ts";
import type { GameState } from "../../src/core/state.ts";
import { type LogEntry, type OnlineSession, onlineSession, type Posted } from "../../src/session/online.ts";
import type { SessionUpdate } from "../../src/session/session.ts";
import { at, battleOf, rules } from "../fixtures/battle.ts";

// Slingers (amber, a1) act before welders (violet, d1)
const duel: GameState = {
  ...battleOf([at("slinger", 0, 2)], [at("welder", 4, 2)]),
  controllers: { amber: "human", violet: "human" },
};
const end = (squad: string): BattleCommand => ({ type: "endTurn", squad });

function network() {
  const log: LogEntry[] = [];
  let kept: { state: GameState; at: number } | null = null;
  let down = false;
  const open = (me: number, { release = "1", state = duel, withKept = false } = {}) => {
    const updates: SessionUpdate[] = [];
    const told = { lost: 0, errors: [] as unknown[], posts: 0 };
    const session: OnlineSession | null = onlineSession({
      ...{ rules, release, state, factions: ["amber", "violet"], me, log: structuredClone(log) },
      kept: withKept ? kept : null,
      async post(number, turn, { save }): Promise<Posted> {
        told.posts++;
        await settle();
        if (down) return "offline";
        if (number !== log.length) return "stale";
        log.push(JSON.parse(JSON.stringify({ seat: me, data: turn })));
        kept = { state: save.state, at: log.length };
        return "ok";
      },
      fetch: async (from) => session?.receive(from, log.slice(from)),
      pause: async () => void (await settle()),
      onLost: () => told.lost++,
      onError: (error) => told.errors.push(error),
    });
    session?.subscribe((update) => updates.push(update));
    session?.start();
    const news = () => session?.receive(0, log);
    return { session: session as OnlineSession, updates, told, news };
  };
  return {
    log,
    open,
    cut: (now: boolean) => {
      down = now;
    },
  };
}
const waitFor = async (done: () => boolean) => {
  for (let tries = 0; !done() && tries < 100; tries++) await settle();
  assert.ok(done(), "nothing came of it");
};
const move = (session: OnlineSession): Command => {
  const found = session.view().legal.find(({ type }) => type === "moveSquad");
  assert.ok(found);
  return found;
};

test("what one does the other sees, and both have the same state", async () => {
  const { open, log } = network();
  const [anna, ben] = [open(0), open(1)];
  assert.equal(anna.session.view().viewer, "amber");
  assert.deepEqual(ben.session.view().legal, []);
  assert.deepEqual(await ben.session.send(end("a1")), { ok: false, reason: "notYourTurn" });
  assert.deepEqual(await anna.session.send(end("a1")), { ok: true });
  await waitFor(() => log.length === 1);
  ben.news();
  assert.ok(ben.session.view().legal.length > 0);
  assert.deepEqual(ben.updates[0]?.events, anna.updates[0]?.events);
  await ben.session.send(end("d1"));
  await waitFor(() => log.length === 2);
  anna.news();
  assert.deepEqual(anna.session.view().state.battle, ben.session.view().state.battle);
  assert.deepEqual([anna.told.lost, ...anna.told.errors, ben.told.lost, ...ben.told.errors], [0, 0]);
});

test("a move stays at home until it can no longer be taken back", async () => {
  const { open, log } = network();
  const { session, updates } = open(0);
  await session.send(move(session));
  assert.equal(session.view().canUndo, true);
  await settle();
  assert.equal(log.length, 0);
  assert.equal(await session.undo(), true);
  assert.deepEqual(updates.at(-1)?.undone, { updates: 1, turn: false });
  await session.send(move(session));
  await session.send(end("a1"));
  await waitFor(() => log.length === 1);
  assert.equal((log[0] as { data: { commands: unknown[] } }).data.commands.length, 2);
  assert.equal(session.view().canUndo, false);
});

test("whoever comes back sees what has happened since their last turn", async () => {
  const { open, log } = network();
  const [anna, ben] = [open(0), open(1)];
  await anna.session.send(end("a1"));
  await waitFor(() => log.length === 1);
  anna.session.close();
  ben.news();
  await ben.session.send(end("d1"));
  await waitFor(() => log.length === 2);
  const again = open(0);
  assert.equal(again.updates.length, 1);
  assert.ok(again.updates[0]?.events.some(({ type }) => type === "roundStarted"));
  assert.deepEqual(again.session.view().state.battle, ben.session.view().state.battle);
});

test("without a connection the turn waits, and goes out later exactly once", async () => {
  const { open, log, cut } = network();
  const { session, told } = open(0);
  cut(true);
  await session.send(end("a1"));
  await waitFor(() => told.posts > 2);
  assert.equal(log.length, 0);
  cut(false);
  await waitFor(() => log.length === 1);
  const { posts } = told;
  for (let more = 0; more < 5; more++) await settle();
  assert.equal(told.posts, posts);
});

test("what is not allowed is skipped on both sides, and does not stop the game", async () => {
  const { open, log } = network();
  const [anna, ben] = [open(0), open(1)];
  const forged = { print: "x", release: "1" };
  log.push({ seat: 1, data: { ...forged, commands: [end("a1")] } });
  log.push(
    { seat: 1, data: "nonsense" },
    { seat: 1, data: null },
    { seat: 7, data: { commands: [end("a1")] } },
  );
  // Allowed, but with a wrong number
  await anna.session.send(end("a1"));
  await waitFor(() => log.length === 5);
  log.push({ seat: 1, data: { ...forged, commands: [end("d1")] } });
  anna.news();
  ben.news();
  assert.deepEqual([anna.told.lost, ben.told.lost], [0, 1], "the own seat has sent something else");
  assert.equal(anna.session.view().active, "violet");
  assert.equal(anna.session.known(), 6);
  const again = open(1);
  assert.equal(again.session.view().active, "violet");
});

test("the same person in two places: the one left behind says so", async () => {
  const { open, log } = network();
  const [here, there] = [open(0), open(0)];
  await here.session.send(end("a1"));
  await waitFor(() => log.length === 1);
  there.news();
  assert.equal(there.told.lost, 1);
});

test("a later version goes on from the last state if it does not get there by itself", async () => {
  const { open, log } = network();
  await open(0).session.send(end("a1"));
  await waitFor(() => log.length === 1);
  // As if the ground were drawn in another way now
  const other = { release: "2", state: { ...duel, random: nextRandom(duel.random) } };
  assert.equal(open(1, other).session, null);
  const { session } = open(1, { ...other, withKept: true });
  assert.equal(session.view().active, "violet");
  await session.send(end("d1"));
  await waitFor(() => log.length === 2);
  assert.equal(open(0, { ...other, withKept: true }).session.view().active, "amber");
});

test("a whole battle, whatever both sides come up with, and it can be opened at any time", async () => {
  const { open, log } = network();
  const both = [open(0), open(1)];
  const rng = createRng(seedRng(7, "moves"));
  for (let count = 0; count < 400; count++) {
    const now = both.find(({ session }) => session.view().legal.length > 0);
    if (!now) break;
    const { legal } = now.session.view();
    const useful = legal.filter(({ type }) => type !== "retreat");
    await now.session.send(rng.pick(useful));
    if (!now.session.view().canUndo) {
      const { length } = log;
      await waitFor(() => log.length > length);
    }
    for (const { news } of both) news();
  }
  const [anna, ben] = both.map(({ session }) => session.view().state.battle);
  assert.ok(anna?.winner);
  assert.deepEqual(anna, ben);
  assert.deepEqual(open(1).session.view().state.battle, anna);
  assert.deepEqual(
    both.flatMap(({ told }) => [told.lost, ...told.errors]),
    [0, 0],
  );
});
