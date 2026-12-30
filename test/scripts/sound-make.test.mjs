import assert from "node:assert/strict";
import { test } from "node:test";
import { MADE } from "../../scripts/lib/sound-make.mjs";
import { loudness, RATE } from "../../scripts/lib/sound-mix.mjs";

test("a sound that is worked out is the same every time, begins softly and ends", () => {
  for (const [name, make] of Object.entries(MADE)) {
    const samples = make(7);
    assert.deepEqual(samples, make(7), name);
    assert.ok(samples.every(Number.isFinite), name);
    assert.ok(Math.abs(samples[0]) < 0.05, name);
    assert.ok(loudness(samples.slice(-RATE / 50)) < loudness(samples) / 4, name);
  }
});
