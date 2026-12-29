import assert from "node:assert/strict";
import { test } from "node:test";
import { packed } from "../../scripts/lib/texts.mjs";
import { de } from "../../src/i18n/de.ts";
import { en } from "../../src/i18n/en.ts";

const asModule = (code) => `data:text/javascript,${encodeURIComponent(code)}`;

/** What the built game would get from the two modules. */
async function unpacked(tables, without) {
  const modules = packed(tables, without);
  const english = asModule(modules.en);
  const german = asModule(modules.de.replace("./en.ts", english));
  return { en: (await import(english)).en, de: (await import(german)).de };
}

test("every text comes back as it was, in both languages", async () => {
  assert.deepEqual(await unpacked({ en, de }), { en: { ...en }, de: { ...de } });
});

test("topics can be left out", async () => {
  const kept = await unpacked({ en, de }, ["world", "worldEvent"]);
  assert.deepEqual(Object.keys(kept.en), Object.keys(kept.de));
  assert.ok(!Object.keys(kept.en).some((key) => /^world(?:Event)?\./.test(key)));
  assert.equal(kept.de["title.play"], de["title.play"]);
});

test("a text with a line break is refused instead of moving all others", () => {
  assert.throws(() => packed({ en: { "a.b": "one\ntwo" }, de: { "a.b": "eins" } }), /line break/);
});
