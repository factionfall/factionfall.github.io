#!/usr/bin/env node
// weight – which modules make the built code large. Builds with source maps into tmp/weight/ and prints for every file of the game
// its largest modules in KB: gzip (their share of the file) and before compression. dist/ stays as it is.
//
// Usage:   npm run weight -- [--top 20] [--only three]
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";
import { fail, helpFrom, repoRoot } from "../lib/cli.mjs";
import { weigh } from "../lib/weight.mjs";

helpFrom(import.meta.url);
const { values } = parseArgs({
  options: { top: { type: "string", default: "20" }, only: { type: "string" } },
});
const top = Number(values.top);
if (!Number.isInteger(top) || top < 1) fail("--top needs a number from 1");

const out = join(repoRoot, "tmp/weight");
const vite = join(repoRoot, "node_modules/vite/bin/vite.js");
execFileSync(process.execPath, [vite, "build", "--sourcemap", "--outDir", out, "--emptyOutDir"], {
  cwd: repoRoot,
  stdio: ["ignore", "ignore", "inherit"],
});
const kb = (bytes) => (bytes / 1024).toFixed(1).padStart(7);
const assets = join(out, "assets");
for (const file of readdirSync(assets).filter((name) => name.endsWith(".js"))) {
  const code = readFileSync(join(assets, file), "utf8");
  const modules = weigh(code, JSON.parse(readFileSync(join(assets, `${file}.map`), "utf8")))
    .filter(({ path }) => path.includes(values.only ?? ""))
    .slice(0, top);
  if (modules.length === 0) continue;
  console.log(`\n${file}: ${kb(gzipSync(code).length).trim()} KB gzip, ${kb(code.length).trim()} KB`);
  for (const { path, gzip, bytes } of modules) console.log(`${kb(gzip)} ${kb(bytes)}  ${path}`);
}
