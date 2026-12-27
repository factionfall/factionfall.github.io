import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot } from "../../scripts/lib/cli.mjs";
import { readPack, storiesRoot } from "../../scripts/lib/stories.mjs";
import { LANGUAGES, pageOf, unitPage } from "../../scripts/lib/unit-pages.mjs";

const pack = await readPack(join(storiesRoot, "arena"));

for (const language of LANGUAGES) {
  test(`the page about who becomes whom is up to date (${language}), otherwise: npm run unit-pages`, () => {
    const page = unitPage(pack, language);
    // Not as a comparison: the difference would be hundreds of lines
    assert.ok(readFileSync(join(repoRoot, pageOf(pack.id, language)), "utf8") === page);
    assert.ok(!page.includes("undefined"), "something has no name");
    const [{ armies, merges }] = pack.ladders;
    for (const army of Object.values(armies))
      for (const { role } of merges)
        assert.ok(page.includes(pack.texts[language][`unit.${army[role]}`]), army[role]);
  });
}
