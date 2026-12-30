#!/usr/bin/env node
// itch – the built game as a ZIP file for itch.io, checked as itch.io shows it: in a frame of a page with another origin, in a folder,
// with a battle against the AI. Uploads nothing. Needs an installed Chrome, Chromium or Edge (or CHROME_PATH).
//
// Usage:   npm run build && npm run itch
// Output:  tmp/factionfall-itch-<version>.zip
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { withPage } from "../lib/browser.mjs";
import { fail, helpFrom, repoRoot } from "../lib/cli.mjs";
import { listFiles } from "../lib/sw.mjs";
import { zip } from "../lib/zip.mjs";

helpFrom(import.meta.url);
const dist = join(repoRoot, "dist");
if (!existsSync(join(dist, "sw.js"))) fail("dist/sw.js is missing: npm run build");
const { version } = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"));

/** For search engines and link previews of our own address. */
const ONLY_AT_HOME = /^(?:pictures\/|google\w+\.html$|robots\.txt$|sitemap\.xml$|llms\.txt$)/;
// What itch.io allows
const MOST_FILES = 1000;
const MOST_BYTES = 500 * 1024 * 1024;

const files = listFiles(dist)
  .filter((path) => !ONLY_AT_HOME.test(path))
  .map((path) => ({ path, data: readFileSync(join(dist, path)) }));
const size = files.reduce((sum, { data }) => sum + data.length, 0);
if (files.length > MOST_FILES || size > MOST_BYTES) fail(`${files.length} files, ${size} bytes: too much`);

const TYPES = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  json: "application/json",
  svg: "image/svg+xml",
  png: "image/png",
};
const FOLDER = "/html/1234567-89/";
const known = new Map(files.map(({ path, data }) => [FOLDER + path, data]));
const missing = new Set();
const game = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  const data = known.get(path);
  if (!data) {
    missing.add(path);
    return response.writeHead(404).end();
  }
  response.setHeader("Content-Type", TYPES[path.split(".").pop()] ?? "application/octet-stream");
  response.end(data);
});
// "localhost" and "127.0.0.1" are two sites for a browser, as itch.io and the server of its games are
await new Promise((done) => game.listen(0, "localhost", done));
const address = `http://localhost:${game.address().port}${FOLDER}index.html`;
const around = createServer((_, response) => {
  response.setHeader("Content-Type", "text/html");
  response.end(
    `<!doctype html><title>itch</title><body style="margin:0"><iframe src="${address}" allow="autoplay; fullscreen *; gamepad; web-share; clipboard-write" allowfullscreen style="border:0;width:960px;height:540px"></iframe>`,
  );
});
await new Promise((done) => around.listen(0, "127.0.0.1", done));

const press = (name) => `(() => {
  const one = [...document.querySelectorAll("button, a")].find((one) => one.offsetParent && one.textContent.trim() === ${JSON.stringify(name)});
  one?.click();
  return Boolean(one);
})()`;
let problems = [];
try {
  problems = await withPage(
    async ({ send, frame }) => {
      await send("Emulation.setDeviceMetricsOverride", {
        ...{ width: 960, height: 540, deviceScaleFactor: 1, mobile: false },
      });
      await send("Page.navigate", { url: `http://127.0.0.1:${around.address().port}/` });
      const { evaluate, until } = await frame(FOLDER);
      await until(`document.querySelectorAll(".story-card").length > 0`);
      if (await evaluate(`Boolean(document.querySelector(".install")?.childElementCount)`))
        throw new Error("The game asks to be installed, although it is in a frame");
      console.log("✓ title screen in the frame of another page");
      await evaluate(
        `localStorage.setItem("factionfall-language", "en"), location.hash = "#story=arena&battle=keg-ahead", location.reload()`,
      );
      await until(press("Start battle"));
      await until(`Boolean(document.querySelector("canvas"))`);
      await until(press("Auto"));
      await until(`/Victory: /.test(document.body.innerText)`);
      console.log("✓ battle against the AI to its end");
      if (!(await evaluate(`Object.keys(localStorage).some((name) => name.startsWith("factionfall-"))`)))
        throw new Error("Nothing is remembered");
      console.log("✓ settings are remembered");
    },
    { timeout: 60_000 },
  );
} catch (error) {
  problems.push(error.message);
} finally {
  for (const server of [game, around]) {
    server.close();
    server.closeAllConnections();
  }
}
for (const path of missing) problems.push(`asked for ${path}, which is not in the archive`);
if (problems.length > 0) fail(problems.join("\n✗ "));

const out = join(repoRoot, "tmp", `factionfall-itch-${version}.zip`);
mkdirSync(join(repoRoot, "tmp"), { recursive: true });
writeFileSync(out, zip(files));
console.log(`✓ ${out}: ${files.length} files, ${Math.round(size / 1024 / 1024)} MB`);
