import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { STARTER, startedFrom, WORKER } from "../../scripts/lib/shared-worker.mjs";

test("the worker is started from the address it has in the built game", () => {
  assert.ok(existsSync(WORKER));
  const code = startedFrom(readFileSync(STARTER, "utf8"), "ADDRESS");
  assert.match(code, /new Worker\(ADDRESS, \{ type: "module" \}\)/);
});

test("whoever starts it in another way is told", () => {
  assert.throws(() => startedFrom('new Worker("worker.js")', "ADDRESS"), /shared-worker\.mjs/);
});
