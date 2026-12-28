import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { SkitDef } from "../../src/story/skit.ts";
import { readKit } from "../../src/view3d/kit.ts";
import { FRIGHT, frightened, nextSkit, roleAt, shakeAt, WALK } from "../../src/view3d/skit.ts";
import arena from "../../stories/arena/story.ts";

const second = () => 1000;
const scene = (cues: SkitDef["cues"], more: Partial<SkitDef["cast"][string]> = {}): SkitDef => ({
  ...{ id: "test", lasts: 9000, still: 10, cues },
  cast: { one: { unit: "somebody", at: -4, ...more } },
});
const at = (skit: SkitDef, now: number) => roleAt(skit, "one", now, second);

test("whoever goes somewhere walks evenly, looks there and then stands about", () => {
  const skit = scene([{ at: 1000, who: "one", to: 4, lasts: 2000 }]);
  assert.equal(at(skit, 500).x, -4);
  assert.equal(at(skit, 500).pose, null);
  assert.equal(at(skit, 2000).x, 0);
  assert.equal(at(skit, 2000).pose?.clip, WALK);
  assert.ok(Math.abs(at(skit, 2000).heading - Math.PI / 2) < 0.001);
  assert.deepEqual([at(skit, 5000).x, at(skit, 5000).pose], [4, null]);
});

test("a later way begins where the one before was interrupted", () => {
  const skit = scene([
    { at: 0, who: "one", to: 4, lasts: 2000 },
    { at: 1000, who: "one", to: -4, lasts: 1000 },
  ]);
  assert.equal(at(skit, 1000).x, 0);
  assert.equal(at(skit, 1500).x, -2);
});

test("a clip can run backwards, repeat, or stay as it ends", () => {
  const back = scene([{ at: 0, who: "one", clip: "Fall", part: [1, 0], rounds: 2 }]);
  assert.equal(at(back, 250).pose?.time, 0.75);
  assert.equal(at(back, 1250).pose?.time, 0.75);
  assert.equal(at(back, 2000).pose, null);
  const stays = scene([{ at: 0, who: "one", clip: "Fall", stays: true }]);
  assert.equal(at(stays, 8000).pose?.time, 1);
});

test("jumps begin and end on the ground, signs go away, and whoever comes later is not there before", () => {
  const skit = scene(
    [
      { at: 100, who: "one", enters: true },
      { at: 100, who: "one", hop: 2, lasts: 400, says: "!" },
      { at: 900, who: "one", leaves: true, shakes: 1 },
    ],
    { later: true },
  );
  assert.equal(at(skit, 50).seen, false);
  assert.deepEqual([at(skit, 100).high, at(skit, 300).high, at(skit, 500).high], [0, 2, 0]);
  assert.deepEqual([at(skit, 300).says, at(skit, 600).says], ["!", null]);
  assert.equal(at(skit, 950).seen, false);
  assert.deepEqual([shakeAt(skit, 899), shakeAt(skit, 900), shakeAt(skit, 2000)], [0, 1, 0]);
});

test("whoever is tapped is over it after a while", () => {
  const role = at(scene([]), 0);
  assert.ok((frightened(role, FRIGHT.jump / 2, false, second)?.high ?? 0) > 0.5);
  assert.equal(frightened(role, FRIGHT.jump, false, second), null);
  assert.equal(frightened(role, 1200, true, second)?.pose?.time, 1);
  assert.equal(frightened(role, FRIGHT.fall, true, second), null);
});

test("no scene comes again before all others were seen, and never twice in a row", () => {
  assert.equal(nextSkit(["a", "b", "c"], ["a", "c"], 0.99), "b");
  assert.notEqual(nextSkit(["a", "b"], ["a", "b"], 0.99), "b");
  assert.equal(nextSkit(["a"], ["a"], 0.5), "a");
  assert.equal(nextSkit([], [], 0.5), null);
});

test("in every scene of the Arena all come from outside, nobody jumps from place to place, and all are gone at the end", () => {
  const file = readFileSync(new URL("../../stories/arena/look/kit.bin", import.meta.url));
  const kit = readKit(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
  const lengthOf = (clip: string) => (kit.clips.get(clip)?.seconds ?? 0) * 1000;
  const { skits, preludes = [] } = arena.look.models;
  for (const skit of [...(skits?.skits ?? []), ...preludes]) {
    // Before a battle the scene has already begun, and things may lie around until the armies are there
    const begun = "arrives" in skit;
    let still = false;
    for (const who of Object.keys(skit.cast)) {
      const role = (now: number) => roleAt(skit, who, now, lengthOf);
      const outside = ({ seen, x, high }: ReturnType<typeof role>) => !seen || Math.abs(x) >= 9 || high >= 8;
      assert.ok(begun || outside(role(0)), `${skit.id}: ${who} is there at the beginning`);
      assert.ok(outside(role(skit.lasts)), `${skit.id}: ${who} is still there at the end`);
      still ||= Math.abs(role(skit.still).x) < 4;
      let last = role(0);
      for (let now = 20; now <= skit.lasts; now += 20) {
        const next = role(now);
        const far = Math.hypot(next.x - last.x, next.high - last.high, next.near - last.near);
        assert.ok(!(next.seen && last.seen) || far < 0.75, `${skit.id}: ${who} jumps by ${far} at ${now}`);
        last = next;
      }
    }
    assert.ok(still, `${skit.id}: nobody is in the still picture`);
  }
});
