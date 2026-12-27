import assert from "node:assert/strict";
import { test } from "node:test";
import { asksAgain } from "../../src/platform/asksAgain.ts";

test("somebody who has answered is left alone for 90 days", () => {
  assert.equal(asksAgain(null, 20_000), true);
  assert.equal(asksAgain("20000", 20_000), false);
  assert.equal(asksAgain("20000", 20_089), false);
  assert.equal(asksAgain("20000", 20_090), true);
});

test("a broken setting or a day in the future counts as never", () => {
  assert.equal(asksAgain("soon", 20_000), true);
  assert.equal(asksAgain("30000", 20_000), true);
});
