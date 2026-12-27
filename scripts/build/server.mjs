#!/usr/bin/env node
// server – builds the server for games over the network (server/, docs/SERVER.md) with the built game inside. Needs Go.
//
// Usage:   npm run build && npm run server            only for this computer: tmp/server/herotactics-server
//          npm run build && npm run server -- --all   for all systems, as files for a release: tmp/server/release/
// Without building it anew after each change of the game: cd server && go run . -site ../dist
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { parseArgs, promisify } from "node:util";
import { fail, helpFrom, repoRoot } from "../lib/cli.mjs";
import { fatBinary } from "../lib/fat.mjs";

helpFrom(import.meta.url);
const { values } = parseArgs({ options: { all: { type: "boolean", default: false } } });
const run = promisify(execFile);
const source = join(repoRoot, "server");
const site = join(source, "site");
const out = join(repoRoot, "tmp", "server");
const dist = join(repoRoot, "dist");
if (!existsSync(join(dist, "version.json"))) fail("dist/ is missing: npm run build");

// Everything but the file that keeps the folder in the repository
for (const name of readdirSync(site)) if (name !== ".gitkeep") rmSync(join(site, name), { recursive: true });
cpSync(dist, site, { recursive: true });
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

/** A program without anything of this computer in it, for `system`, or for this one. */
async function build(file, system, processor) {
  const env = { ...process.env, CGO_ENABLED: "0", ...(system && { GOOS: system, GOARCH: processor }) };
  const target = join(out, file);
  try {
    await run("go", ["build", "-trimpath", "-ldflags=-s -w", "-o", target, "."], { cwd: source, env });
  } catch (error) {
    fail(`go build ${file}: ${error.stderr || error.message}`);
  }
  return target;
}

if (!values.all) {
  const file = await build(process.platform === "win32" ? "herotactics-server.exe" : "herotactics-server");
  console.log(`✓ ${file}`);
  process.exit(0);
}

const release = join(out, "release");
mkdirSync(release);
const NAME = "herotactics-server";
/** Packed, because a browser forgets that a file is a program. */
async function pack(content, name) {
  const folder = join(out, name);
  mkdirSync(folder);
  writeFileSync(join(folder, NAME), content);
  chmodSync(join(folder, NAME), 0o755);
  await run("tar", ["-czf", join(release, `${NAME}-${name}.tar.gz`), "-C", folder, NAME]);
}
const [arm, intel, linux, linuxArm] = await Promise.all([
  build("mac-arm64", "darwin", "arm64"),
  build("mac-amd64", "darwin", "amd64"),
  build("for-linux", "linux", "amd64"),
  build("for-linux-arm64", "linux", "arm64"),
  build(join("release", `${NAME}-windows.exe`), "windows", "amd64"),
]);
await pack(fatBinary([readFileSync(intel), readFileSync(arm)]), "macos");
await pack(readFileSync(linux), "linux");
await pack(readFileSync(linuxArm), "linux-arm64");
const sums = readdirSync(release).map((name) => {
  const content = readFileSync(join(release, name));
  console.log(`✓ ${name} (${(content.length / 1024 ** 2).toFixed(1)} MB)`);
  return `${createHash("sha256").update(content).digest("hex")}  ${name}\n`;
});
writeFileSync(join(release, "SHA256SUMS.txt"), sums.join(""));

// What is new, for the page of the release
const { version, repository } = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"));
const changes = readFileSync(join(repoRoot, "CHANGELOG.md"), "utf8").split(/^## /m);
const news = changes.find((one) => one.split(/\s/)[0] === version);
if (!news) fail(`CHANGELOG.md has no section "## ${version}"`);
const guide = `${repository.url.replace(/^git\+|\.git$/g, "")}/blob/main/docs/SERVER.md`;
writeFileSync(
  join(release, "NOTES.md"),
  `Play in the browser: https://herotactics.github.io/\n\nThe files below are the server for games with friends: [how it works](${guide}).\n${news.slice(news.indexOf("\n"))}`,
);
