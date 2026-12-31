#!/usr/bin/env node
// check-browsers – opens the built game in Firefox and WebKit (what Safari is made of), as a computer and as a phone: title, a battle by hand and
// by the AI, the tournament, the map of the campaign, the book, and all of it again without a server. Reports errors and whether something is wider than the window.
//
// Usage:   npm run build && node scripts/build/check-browsers.mjs <folder with playwright> [--shots tmp/browsers] [--only webkit]
//          Playwright is no part of this repository, because only this needs it. In any empty folder outside of it:
//          npm init -y && npm i playwright && PLAYWRIGHT_BROWSERS_PATH=$PWD/bin npx playwright install firefox webkit
// Example: node scripts/build/check-browsers.mjs ~/playwright
// Output:  one line for each step and browser. Exit code 1 if something failed. WebKit is not Safari itself: sound, the home screen and
//          touch need a real iPhone
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { onTheMap } from "../lib/campaign-map.mjs";
import { fail, helpFrom, repoRoot } from "../lib/cli.mjs";
import { listFiles } from "../lib/sw.mjs";

helpFrom(import.meta.url);
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { shots: { type: "string", default: "tmp/browsers" }, only: { type: "string", default: "" } },
});
const site = join(repoRoot, "dist");
if (!existsSync(join(site, "sw.js"))) fail("dist/sw.js is missing: npm run build");
if (!positionals[0]) fail("Which folder has playwright? See --help");
const home = resolve(positionals[0]);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= join(home, "bin");
const { firefox, webkit, devices } = createRequire(join(home, "package.json"))("playwright");
const shots = resolve(repoRoot, values.shots);
mkdirSync(shots, { recursive: true });

const TYPES = {
  ...{ ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" },
  ...{ ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" },
};
// Three.js fills some textures late, which Firefox mentions. The page gives its context back itself when a board closes, and
// the last one is about what Playwright adds for its pictures
const HARMLESS = /lazy initialization|no further warnings|context was lost|Refused to apply a stylesheet/;
const files = new Set(listFiles(site));

async function serve() {
  let online = true;
  const server = createServer((request, response) => {
    if (!online) return request.socket.destroy();
    const path = new URL(request.url, "http://localhost").pathname.slice(1) || "index.html";
    if (!files.has(path)) return response.writeHead(404).end();
    response.setHeader("Content-Type", TYPES[extname(path)] ?? "application/octet-stream");
    response.end(readFileSync(join(site, path)));
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const close = () => {
    server.closeAllConnections();
    server.close();
  };
  return { url: `http://127.0.0.1:${server.address().port}/`, close, stop: () => (online = false) };
}

/** Goes through the game in one browser. Every step is tried, whatever became of the one before. */
async function tour(name, type, options) {
  const lines = [];
  const host = await serve();
  const browser = await type.launch().catch((error) => {
    // Or it would wait for visitors forever
    host.close();
    throw error;
  });
  try {
    const page = await (await browser.newContext({ locale: "en-GB", ...options })).newPage();
    const complain = (text) => HARMLESS.test(text) || lines.push(`✗ ${text.slice(0, 300)}`);
    page.on("pageerror", ({ message }) => complain(message));
    page.on("console", (said) => said.type() === "error" && complain(said.text()));
    // Not waitForFunction: the Content Security Policy of the page forbids what it does
    const until = async (expression) => {
      for (
        const end = Date.now() + 20_000;
        !(await page.evaluate(expression));
        await page.waitForTimeout(100)
      )
        if (Date.now() > end) throw new Error(`not within 20 s: ${expression}`);
    };
    const go = (hash) => page.evaluate((to) => location.assign(to), `#story=arena${hash}`);
    const step = async (what, run) => {
      const said = await run().then(
        (more) => `✓ ${what}${more ? `: ${more}` : ""}`,
        ({ message }) => `✗ ${what}: ${message.split("\n")[0]}`,
      );
      lines.push(said);
      await page.screenshot({ path: join(shots, `${name}-${what}.png`) });
    };
    await step("title", async () => {
      await page.goto(host.url);
      await until(`document.querySelectorAll(".story-start > .muted:not(:empty)").length > 0`);
    });
    await step("battle", async () => {
      await go("&battle=take-heart");
      await until(`Boolean(document.querySelector(".setup-screen [type=submit]"))`);
      await page.click(".setup-screen [type=submit]");
      await until(`Boolean(document.querySelector(".board-area canvas"))`);
      await page.waitForTimeout(2000);
      const frames = await page.evaluate(
        () =>
          new Promise((done) => {
            let count = 0;
            const start = performance.now();
            const next = () => {
              count++;
              if (performance.now() - start < 1000) requestAnimationFrame(next);
              else done(count);
            };
            next();
          }),
      );
      return `${frames} frames a second`;
    });
    await step("ai", async () => {
      await page.keyboard.press("a");
      await until(`document.querySelectorAll(".battle-log li").length > 3`);
    });
    await step("tournament", async () => {
      await go("&ladder=tournament");
      await until(`Boolean(document.querySelector(".setup-screen, .camp-header"))`);
    });
    await step("campaign-map", async () => {
      await page.evaluate((state) => localStorage.setItem("factionfall-campaign", state), onTheMap);
      await page.goto("about:blank");
      await page.goto(`${host.url}#story=arena&campaign=old-treaty`);
      await until(`Boolean(document.querySelector(".talk-screen"))`);
      await page.getByRole("button", { name: "Skip" }).click();
      await until(`Boolean(document.querySelector(".realm-map .near"))`);
      // The first tap shows the way, the second one goes it
      await page.locator(".realm-map .near").nth(4).click({ timeout: 5000 });
      await until(`Boolean(document.querySelector(".realm-ground .route"))`);
      await page.locator(".realm-map .near").nth(4).click({ timeout: 5000 });
      await until(`!document.querySelector(".realm-ground .route")`);
      await page.getByRole("button", { name: "End round" }).click();
      await until(`document.querySelector(".realm-goal progress")?.value === 1`);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (wide > 0) throw new Error(`${wide} pixels wider than the window`);
    });
    await step("book", async () => {
      await go("&book=");
      await until(`document.querySelectorAll(".city-cards > *").length > 20`);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (wide > 0) throw new Error(`${wide} pixels wider than the window`);
    });
    await step("offline", async () => {
      host.stop();
      await page.goto("about:blank");
      await page.goto(`${host.url}#story=arena`);
      await until(`document.querySelectorAll("main a, main button, .button").length > 2`);
    });
  } finally {
    await browser.close();
    host.close();
  }
  return lines;
}

const { defaultBrowserType: _, isMobile: __, userAgent: ___, ...phone } = devices["iPhone 14"];
const desk = { viewport: { width: 1280, height: 800 } };
const tours = [
  ["firefox", firefox, desk],
  ["firefox-phone", firefox, phone],
  ["webkit", webkit, desk],
  ["webkit-phone", webkit, devices["iPhone 14"]],
].filter(([name]) => name.startsWith(values.only));
const said = await Promise.all(
  tours.map((one) => tour(...one).catch(({ message }) => [`✗ stopped: ${message.slice(0, 600)}`])),
);
for (const [index, [name]] of tours.entries()) console.log(`${name}\n  ${said[index].join("\n  ")}`);
if (said.flat().some((line) => line.startsWith("✗"))) process.exitCode = 1;
