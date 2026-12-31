// Enemies who adapt to the army of the player, and what the weaker of two people gets (GAME_DESIGN §6).
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  afterBattle,
  findLadder,
  type LadderSquad,
  type LadderState,
  startLadder,
} from "../../src/core/ladder.ts";
import { strengthOf } from "../../src/core/ladderBalance.ts";
import { challenge, foeLevelOf, foesOf, ladderBattle, strengthsOf } from "../../src/core/ladderBattle.ts";
import { evenedOut } from "../../src/core/ladderCustom.ts";
import { freeBattle } from "../../src/core/ladderFree.ts";
import { readLadder } from "../../src/core/ladderRead.ts";
import { readTerms, versusBattle } from "../../src/core/ladderVersus.ts";
import type { LadderDef, StoryPack } from "../../src/story/types.ts";
import story from "../fixtures/stories/mini/story.ts";

const mini: StoryPack = {
  ...story,
  units: (story as StoryPack).units.map((unit) => ({ ...unit, cost: { credits: unit.cost?.credits ?? 6 } })),
};
const roster = findLadder(mini, "roster") as LadderDef;
const balance = {
  ...{ from: 2, percent: 95, victory: 5, defeat: 10, least: -30, highest: 40 },
  ...{ most: 60, each: 3, times: 1 },
};
const def: LadderDef = {
  ...roster,
  balance,
  levels: { experience: 10, more: 5, shield: 2, most: 9 },
  custom: { id: "own-army", budget: { credits: 60 }, squads: [{ role: 0, rank: 1 }] },
};
const squad = (id: string, more: Partial<LadderSquad> = {}): LadderSquad => ({
  ...{ id, unit: "slinger", experience: 0, ...more },
});
const army = (squads: readonly LadderSquad[], more: Partial<LadderState> = {}): LadderState => ({
  ...startLadder(def, { faction: "amber", difficulty: "normal", seed: 1 }),
  ...{ won: 2, squads, ...more },
});
const trio = [squad("a1"), squad("a2"), squad("a3")];
const veterans = trio.map((one) => ({ ...one, level: 6, growths: Array(6).fill("sharp") as string[] }));

test("more of them, better ones and those with a shield are stronger", () => {
  const foe = [{ unit: "welder" }];
  const strength = (...units: readonly string[]) =>
    strengthOf(
      mini,
      units.map((unit) => ({ unit })),
      foe,
    );
  assert.ok(Math.abs(strength("slinger", "slinger") - 2 * strength("slinger")) <= 2);
  assert.ok(strength("slinger~stout") > strength("slinger"));
  assert.ok(strength("slinger~sharp") > strength("slinger"));
  assert.ok(strengthOf(mini, [{ unit: "slinger", shield: 5 }], foe) > strength("slinger"));
  assert.ok(Number.isInteger(strength("slinger")));
});

test("the stronger the army, the more the enemies have trained, and never less than it takes", () => {
  const [weak, strong] = [army(trio), army(veterans)];
  assert.ok(foeLevelOf(mini, def, strong) > foeLevelOf(mini, def, weak));
  const { own, foes } = strengthsOf(mini, def, strong);
  assert.ok(
    foes * 100 >= own * balance.percent && foes * 100 < own * (balance.percent + 25),
    `${own} ${foes}`,
  );
  const level = foeLevelOf(mini, def, strong);
  const { battle } = ladderBattle(mini, def, strong);
  for (const { side, shield } of battle?.squads ?? [])
    assert.equal(shield, 2 * (side === "attacker" ? 6 : level));
});

test("not before the battle from which it holds, and not without it", () => {
  assert.equal(foeLevelOf(mini, def, army(veterans, { won: 0 })), 0);
  assert.equal(foeLevelOf(mini, { ...roster, levels: def.levels } as LadderDef, army(veterans)), 0);
  assert.equal(foeLevelOf(mini, def, army([])), 0);
});

test("whoever asks for harder enemies gets them on top of it", () => {
  // Against the ones who have a rank to go
  const state = army(veterans, { faction: "violet" });
  const rough = challenge(mini, def, state, "rough");
  assert.equal(foeLevelOf(mini, def, rough), foeLevelOf(mini, def, state));
  assert.notDeepEqual(foesOf(mini, def, rough), foesOf(mini, def, state));
});

test("a division borrows from others who has merged, more for a strong army and less for a weak one", () => {
  const merged = [[], [[1]], [[1], [1]]];
  const step = { ...(def.steps[2] as LadderDef["steps"][number]), foes: Array(3).fill({ role: 0, rank: 1 }) };
  const divided: LadderDef = { ...def, division: { level: 1, raised: 0, merged, steps: [step] } };
  const place = { won: 0, division: 2 };
  const count = (squads: readonly LadderSquad[]) =>
    foesOf(mini, divided, army(squads, place)).filter((unit) => unit === "slinger").length;
  assert.ok(count(veterans) >= count([squad("a1")]));
  assert.equal(foesOf(mini, divided, army(veterans, place)).length, 3);
  const { own, foes } = strengthsOf(mini, divided, army(veterans, place));
  assert.ok(foes * 100 >= own * balance.percent);
});

test("victories make the enemies stronger, defeats weaker, up to a limit", () => {
  const after = (state: LadderState, winner: "attacker" | "defender") => {
    const { battle } = ladderBattle(mini, def, state);
    return afterBattle(mini, def, state, { ...(battle ?? assert.fail()), winner }).state;
  };
  assert.equal(after(army(trio), "attacker").form, 5);
  assert.equal(after(army(trio), "defender").form, -10);
  assert.equal("form" in after(army(trio, { form: 10 }), "defender"), false);
  assert.equal(after(army(trio, { form: 38 }), "attacker").form, 40);
  assert.equal(after(army(trio, { form: -25 }), "defender").form, -30);
  assert.equal(after(army(trio, { won: 0 }), "attacker").form, undefined, "before it holds");
  const level = (form: number) => foeLevelOf(mini, def, army(veterans, { form }));
  assert.ok(level(40) > level(0) && level(0) > level(-30));
});

test("the form is kept, and nothing strange comes out of storage", () => {
  const read = (form: unknown, ladder = def) =>
    readLadder(mini, ladder, JSON.parse(JSON.stringify({ ...army(trio), form })))?.form;
  assert.equal(read(15), 15);
  assert.equal(read(undefined), undefined);
  assert.equal(read(999), 40);
  assert.equal(read("5"), undefined);
  assert.equal(read(15, roster), undefined);
});

const slots = (count: number) => Array.from({ length: count }, () => ({ role: 0, rank: 1 }));

test("the weaker of two armies gets trainings, whichever side it is on, and equal ones get none", () => {
  const side = (faction: string, count: number) => ({ faction, army: slots(count) });
  assert.equal(evenedOut(mini, def, [side("violet", 2), side("amber", 2)]), null);
  const right = evenedOut(mini, def, [side("violet", 3), side("amber", 2)]);
  assert.equal(right?.side, "defender");
  assert.ok(right.left > 0 && right.left <= 2 * balance.each);
  assert.equal(evenedOut(mini, def, [side("violet", 2), side("amber", 3)])?.side, "attacker");
  assert.equal(evenedOut(mini, roster, [side("violet", 1), side("amber", 3)]), null);
});

test("between two people it is evened out, against the AI and in games from before it is not", () => {
  const terms = { place: "hangar", size: "own-army" };
  const parties = [
    { faction: "violet", army: slots(1) },
    { faction: "amber", army: slots(3) },
  ] as const;
  const fair = readTerms(mini, def, { ...terms, even: true }) ?? assert.fail();
  assert.equal(versusBattle(mini, def, fair, parties, 1).battle?.trainings?.side, "attacker");
  const old = readTerms(mini, def, terms) ?? assert.fail();
  assert.equal(versusBattle(mini, def, old, parties, 1).battle?.trainings, null);
  const choice = { own: "violet", other: "amber", ...terms, army: slots(1), rivals: slots(3) };
  assert.ok(freeBattle(mini, def, { ...choice, opponent: "human" }, 1).battle?.trainings);
  assert.equal(freeBattle(mini, def, { ...choice, opponent: "normal" }, 1).battle?.trainings, null);
});
