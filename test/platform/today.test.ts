import assert from "node:assert/strict";
import { test } from "node:test";
import { agoText, dateText, dayCode, dayFrom, dayOf, weekdayText } from "../../src/platform/today.ts";

test("a day is the one of the calendar on the wall, from midnight to midnight", () => {
  const morning = dayOf(new Date(2026, 11, 26, 0, 1));
  assert.equal(dayOf(new Date(2026, 11, 26, 23, 59)), morning);
  assert.equal(dayOf(new Date(2026, 11, 27, 0, 0)), morning + 1);
  // Over the change of the clocks as well
  assert.equal(dayOf(new Date(2026, 2, 30)) - dayOf(new Date(2026, 2, 28)), 2);
  assert.equal(dateText(morning, "de"), "26. Dezember 2026");
  assert.equal(dateText(morning, "en"), "December 26, 2026");
});

test("how long ago something was, in the largest unit that fits", () => {
  const minute = 60_000;
  const now = 1_800_000_000_000;
  const ago = (minutes: number) => agoText(now - minutes * minute, now, "en");
  assert.deepEqual(
    [ago(0), ago(-5), ago(1), ago(119), ago(24 * 60), ago(24 * 60 * 9)],
    [...["this minute", "this minute", "1 minute ago", "1 hour ago", "yesterday", "9 days ago"]],
  );
});

test("a day in an address is read as it was written, and nothing else is a day", () => {
  const day = dayFrom("2026-12-28") ?? assert.fail();
  assert.equal(dayCode(day), "2026-12-28");
  assert.equal(weekdayText(day, "en"), "Mon");
  for (const other of ["today", "2026-02-30", "2026-13-01", "26-12-28", "", "2026-12-28x"])
    assert.equal(dayFrom(other), null);
});
