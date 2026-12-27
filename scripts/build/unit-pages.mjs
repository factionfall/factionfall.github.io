#!/usr/bin/env node
// Writes the pages for players that show who can become whom, one for each language: docs/stories/<story>-units.md and .de.md
//
// Usage:   npm run unit-pages     after a change of units, prices or ways to merge
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { helpFrom, repoRoot } from "../lib/cli.mjs";
import { readPack, storiesRoot } from "../lib/stories.mjs";
import { LANGUAGES, pageOf, unitPage } from "../lib/unit-pages.mjs";

helpFrom(import.meta.url);
const pack = await readPack(join(storiesRoot, "arena"));
for (const language of LANGUAGES) {
  const path = pageOf(pack.id, language);
  writeFileSync(join(repoRoot, path), unitPage(pack, language));
  console.log(path);
}
