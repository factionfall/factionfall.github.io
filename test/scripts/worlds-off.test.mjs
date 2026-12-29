import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot } from "../../scripts/lib/cli.mjs";
import { askedFor, closed, DOORS, TOPICS } from "../../scripts/lib/worlds-off.mjs";
import { en } from "../../src/i18n/en.ts";

const read = (file) => readFileSync(join(repoRoot, "src", file), "utf8");

test("every door that is closed exists and keeps its names", () => {
  for (const file of DOORS) {
    assert.ok(existsSync(join(repoRoot, "src", file)), file);
    const code = read(file);
    // `export { … }` or a class would be lost without a word
    assert.ok(!/^export (?!const |function |type |interface )/m.test(code), `${file} exports in another way`);
    assert.match(closed(code), /^export const \w+ = off;$/m);
  }
});

test("only the texts of the world map vanish", () => {
  const gone = Object.keys(en).filter((key) => TOPICS.includes(key.split(".")[0]));
  assert.ok(gone.some((key) => key.startsWith("worldEvent.")));
  assert.ok(gone.length > 100);
  assert.deepEqual(
    gone.filter((key) => /^(?:ladder|battle|event|field|squad|obstacle)\./.test(key)),
    [],
  );
});

test("notices code that still asks for one of them", () => {
  assert.deepEqual(askedFor(["city.title", "ladder.title"].map((key) => `t("${key}")`).join()), [
    '"city.title',
  ]);
});
