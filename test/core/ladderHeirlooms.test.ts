import assert from "node:assert/strict";
import { test } from "node:test";
import {
  afterBattle,
  findLadder,
  type LadderState,
  nextDivision,
  recruit,
  startLadder,
} from "../../src/core/ladder.ts";
import { ladderBattle } from "../../src/core/ladderBattle.ts";
import { heirloomOffers, takeHeirloom } from "../../src/core/ladderHeirlooms.ts";
import { readLadder } from "../../src/core/ladderRead.ts";
import { kindOf, type Rules, unitDef } from "../../src/core/rules.ts";
import type { LadderDef } from "../../src/story/types.ts";
import mini from "../fixtures/stories/mini/story.ts";

const rules: Rules = {
  ...mini,
  heirlooms: [
    { id: "thick-hull", armour: 1, initiative: -1 },
    { id: "bubble", shield: 6 },
    { id: "salvage", reward: { credits: 7 } },
    { id: "manual", experience: 50 },
    { id: "spare-drum", features: [{ obstacle: "drum", count: [1, 1], columns: [2, 2] }] },
  ],
};
const base = findLadder(mini, "roster") as LadderDef;
const def: LadderDef = {
  ...base,
  heirlooms: { from: [2, 3], offers: 3, most: 3 },
  division: { level: 0, raised: 0, steps: base.steps },
};
const start: LadderState = {
  ...startLadder(def, { faction: "amber", difficulty: "normal", seed: 5 }),
  purse: { credits: 500 },
};
const army = recruit(rules, def, start, "welder", 0);
const offered = (state: LadderState) => heirloomOffers(rules, def, state).map(({ id }) => id);
const having = (id: string): LadderState => ({ ...army, won: 1, heirlooms: [id] });

test("one of three from its battle on, the same ones however often one looks, and each only once", () => {
  assert.deepEqual(offered(army), []);
  const now = { ...army, won: 1 };
  const offers = offered(now);
  assert.equal(new Set(offers).size, 3);
  assert.deepEqual(offered({ ...now, fought: 9 }), offers);
  const after = takeHeirloom(rules, def, now, offers[0] ?? "");
  assert.deepEqual(after.heirlooms, [offers[0]]);
  assert.deepEqual(offered(after), []);
  assert.throws(() => takeHeirloom(rules, def, after, offers[1] ?? ""), /No heirloom/);
  assert.ok(!offered({ ...after, won: 2 }).includes(offers[0] ?? ""));
});

test("whoever goes on into the divisions gets one more each time, up to the limit", () => {
  const two = { ...army, won: def.steps.length, heirlooms: ["bubble", "manual"] };
  assert.deepEqual(offered(two), []);
  const next = nextDivision(def, two);
  assert.equal(offered(next).length, 3);
  assert.deepEqual(offered({ ...next, division: 4, heirlooms: ["bubble", "manual", "salvage"] }), []);
});

test("values hold for every own squad and for nobody else", () => {
  const { battle } = ladderBattle(rules, def, having("thick-hull"));
  assert.ok(battle);
  const [own, foe] = ["attacker", "defender"].map((side) => battle.squads.find((one) => one.side === side));
  assert.ok(own && foe);
  assert.equal(kindOf(own.unit), "welder");
  assert.equal(unitDef(rules, own.unit).armour, unitDef(rules, "welder").armour + 1);
  assert.equal(foe.unit, kindOf(foe.unit));
});

test("shield and board", () => {
  const shielded = ladderBattle(rules, def, having("bubble")).battle;
  assert.deepEqual(
    shielded?.squads.map(({ side, shield }) => [side, shield]),
    [
      ["attacker", 6],
      ["defender", 0],
    ],
  );
  const { battle } = ladderBattle(rules, def, having("bubble"));
  assert.equal(battle?.squads[0]?.unit, "welder", "nothing that would change a squad");
});

test("a victory brings more, a defeat does not", () => {
  const winner = (state: LadderState, winner: "attacker" | "defender") => {
    const { battle } = ladderBattle(rules, def, state);
    assert.ok(battle);
    return afterBattle(rules, def, state, { ...battle, winner }).report;
  };
  const plain = { ...army, won: 1 };
  const more = (state: LadderState, side: "attacker" | "defender") =>
    (winner(state, side).earned.credits ?? 0) - (winner(plain, side).earned.credits ?? 0);
  assert.equal(more(having("salvage"), "attacker"), 7);
  assert.equal(more(having("salvage"), "defender"), 0);
  const learned = (state: LadderState) => winner(state, "attacker").squads[0]?.learned;
  assert.deepEqual([learned(plain), learned(having("manual"))], [20, 30]);
});

test("from storage only what is known, once, and not more than there could be", () => {
  const read = (heirlooms: unknown) => readLadder(rules, def, { ...army, won: 1, heirlooms })?.heirlooms;
  assert.deepEqual(read(["bubble"]), ["bubble"]);
  assert.deepEqual(read(["gone", "bubble", "bubble", "manual"]), ["bubble"]);
  for (const broken of [undefined, "bubble", [3], {}]) assert.equal(read(broken), undefined);
});
