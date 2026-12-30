#!/usr/bin/env node
// stamp-sw – writes dist/sw.js (file lists and content hash for offline play, logic in lib/sw.mjs) and
// dist/version.json, by which release-push.mjs recognises the live version, and dist/changes.json, which says what is new in it.
// Runs after `vite build`.
//
// Usage:   npm run build
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { changesFile } from "../lib/changes.mjs";
import { fail, helpFrom, repoRoot } from "../lib/cli.mjs";
import { stampDist } from "../lib/sw.mjs";

helpFrom(import.meta.url);
const dist = join(repoRoot, "dist");
if (!existsSync(join(dist, "index.html"))) fail("dist/ is missing: npm run build");
const { version } = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"));
writeFileSync(join(dist, "version.json"), JSON.stringify({ version }));
const changelog = (name) => readFileSync(join(repoRoot, name), "utf8");
const changes = changesFile({ en: changelog("CHANGELOG.md"), de: changelog("CHANGELOG.de.md") });
writeFileSync(join(dist, "changes.json"), JSON.stringify(changes));
const stamped = stampDist(dist, version);
console.log(`✓ dist/sw.js ${stamped.version}: ${stamped.files} program files, ${stamped.stories} stories`);
