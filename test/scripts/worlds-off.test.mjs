import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot } from "../../scripts/lib/cli.mjs";
import { askedFor, closed, DOORS, withoutTopics } from "../../scripts/lib/worlds-off.mjs";
import { de } from "../../src/i18n/de.ts";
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

test("only the texts of the world map vanish, in both languages the same ones", () => {
  const keysOf = (file) =>
    [...withoutTopics(read(file)).matchAll(/^ {2}"([^"]+)":/gm)].map(([, key]) => key).sort();
  const kept = keysOf("i18n/en.ts");
  assert.deepEqual(keysOf("i18n/de.ts"), kept);
  const gone = Object.keys(en).filter((key) => !kept.includes(key));
  assert.ok(gone.includes("worldEvent.heroMoved") || gone.some((key) => key.startsWith("worldEvent.")));
  assert.ok(gone.length > 100);
  assert.deepEqual(
    gone.filter((key) => /^(?:ladder|battle|event|field|squad|obstacle)\./.test(key)),
    [],
  );
  assert.equal(Object.keys(de).length, Object.keys(en).length);
});

test("notices code that still asks for one of them", () => {
  assert.deepEqual(askedFor(["city.title", "ladder.title"].map((key) => `t("${key}")`).join()), [
    '"city.title',
  ]);
});
