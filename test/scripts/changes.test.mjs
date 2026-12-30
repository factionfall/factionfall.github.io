import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { changesFile, readChanges } from "../../scripts/lib/changes.mjs";
import { repoRoot } from "../../scripts/lib/cli.mjs";
import { changesSince, isNewer } from "../../src/platform/changes.ts";

const en =
  "# Changelog\n\n## Unreleased\n\n- Later\n\n## 1.10.0 – 2026-02-01\n\nWater.\n\n- **Rain:** wet\n  and cold\n- Wind\n\n## 1.9.0 – 2026-01-01\n\n- Sun\n";
const de = "# Änderungen\n\n## 1.10.0 – 2026-02-01\n\nWasser.\n\n- **Regen:** nass\n- Wind\n";

test("a changelog is read by version, without what is not out yet", () => {
  assert.deepEqual(readChanges(en), [
    { version: "1.10.0", date: "2026-02-01", intro: "Water.", points: ["**Rain:** wet and cold", "Wind"] },
    { version: "1.9.0", date: "2026-01-01", intro: "", points: ["Sun"] },
  ]);
});

test("only what every language tells is shown, and only what came after the installed version", () => {
  const file = changesFile({ en, de });
  assert.deepEqual(
    file.map(({ version }) => version),
    ["1.10.0"],
  );
  assert.equal(file[0].texts.de.intro, "Wasser.");
  assert.equal(changesSince(file, "1.9.0").length, 1);
  assert.equal(changesSince(file, "1.10.0").length, 0);
  assert.deepEqual(changesSince([{ version: "9.0.0" }, null, 3], "1.0.0"), []);
  assert.deepEqual(changesSince("nothing", "1.0.0"), []);
});

test("versions are numbers, not letters", () => {
  assert.ok(isNewer("1.10.0", "1.9.9"));
  assert.ok(isNewer("2.0.0", "1.99.0"));
  assert.ok(!isNewer("1.9.0", "1.9.0"));
  assert.ok(!isNewer("1.9.0", "1.10.0"));
});

test("since 1.17.0 both changelogs tell the same versions, point by point", () => {
  const [english, german] = ["CHANGELOG.md", "CHANGELOG.de.md"].map((name) =>
    readChanges(readFileSync(join(repoRoot, name), "utf8"))
      .filter(({ version }) => isNewer(version, "1.16.0"))
      .map(({ version, date, points }) => [version, date, points.length]),
  );
  assert.deepEqual(german, english);
});
