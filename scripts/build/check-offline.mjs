#!/usr/bin/env node
// check-offline – plays through offline use and an update of the built game in a headless browser: everything is
// stored, title, every story and a battle against the AI open without a server, the browser finds the app installable, a
// battlefield looks the same after the graphics card was lost, a new version is loaded only after the button on the title screen, old files are removed. In a build with world maps also that a game there is saved and survives a reload. Also reports what the Content Security Policy blocks.
// Needs an installed Chrome, Chromium or Edge (or CHROME_PATH). Works on a copy of dist/ in tmp/.
//
// Usage:   npm run build && npm run offline
import { appendFileSync, cpSync, existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { withPage } from "../lib/browser.mjs";
import { fail, helpFrom, repoRoot } from "../lib/cli.mjs";
import { listFiles, stampDist } from "../lib/sw.mjs";

helpFrom(import.meta.url);
if (!existsSync(join(repoRoot, "dist/sw.js"))) fail("dist/sw.js is missing: npm run build");
const site = join(repoRoot, "tmp/offline");
rmSync(site, { recursive: true, force: true });
cpSync(join(repoRoot, "dist"), site, { recursive: true });

// At the root, as on GitHub Pages
const BASE = "/";
const TYPES = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  json: "application/json",
  svg: "image/svg+xml",
  png: "image/png",
  webmanifest: "application/manifest+json",
};
/** Until the battlefield is drawn and nothing moves but the breath of the figures. */
const SETTLE = 1500;
/** Mean of the whole page, from 0 to 255. */
async function brightness({ send, evaluate }) {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  return evaluate(`(async () => {
    const picture = new Image();
    picture.src = "data:image/png;base64,${data}";
    await picture.decode();
    const pen = Object.assign(document.createElement("canvas"), { width: 100, height: 100 }).getContext("2d");
    pen.drawImage(picture, 0, 0, 100, 100);
    const { data } = pen.getImageData(0, 0, 100, 100);
    return data.reduce((sum, value, at) => sum + (at % 4 < 3 ? value : 0), 0) / 30000;
  })()`);
}

let online = true;
const asked = [];
const server = createServer((request, response) => {
  if (!online) return request.socket.destroy();
  const path = new URL(request.url, "http://localhost").pathname.slice(BASE.length) || "index.html";
  asked.push(path);
  if (!listFiles(site).includes(path)) return response.writeHead(404).end();
  response.setHeader("Content-Type", TYPES[path.split(".").pop()] ?? "application/octet-stream");
  response.end(readFileSync(join(site, path)));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const url = `http://127.0.0.1:${server.address().port}${BASE}`;

const stories = JSON.parse(readFileSync(join(site, "stories/index.json"), "utf8"));
// Each campaign has a card of its own beside that of its story
const cards = stories.reduce((count, { campaigns = [] }) => count + 1 + campaigns.length, 0);
const CARDS = `document.querySelectorAll(".story-card").length === ${cards}`;
const STORED = `document.querySelectorAll(".story-start > .muted:not(:empty)").length === ${cards}`;
const done = (step) => console.log(`✓ ${step}`);

let problems = [];
try {
  problems = await withPage(async ({ send, evaluate, until }) => {
    // The page only tells its own origin's caches apart by name: one of another project must survive
    await send("Page.navigate", { url });
    await until(`${CARDS} && ${STORED}`);
    await evaluate(`caches.open("other-project")`);
    const current = await evaluate("caches.keys()");
    const before = [...current];
    done("program and stories stored");

    const { installabilityErrors } = await send("Page.getInstallabilityErrors");
    if (installabilityErrors.length > 0)
      throw new Error(`Not installable: ${JSON.stringify(installabilityErrors)}`);
    done("installable");

    online = false;
    server.closeAllConnections();
    for (const { id } of stories) {
      await send("Page.navigate", { url: "about:blank" });
      await send("Page.navigate", { url: `${url}#story=${encodeURIComponent(id)}` });
      // The map of the story, or the figures to choose from
      await until(`Boolean(document.querySelector(".map-area canvas, .setup-screen canvas"))`);
    }
    await send("Page.navigate", { url: "about:blank" });
    await send("Page.navigate", { url });
    await until(CARDS);
    done("title and stories open offline");

    // Its worker is a file of its own, so the policy and the stored files both have to allow for it. It plays both sides,
    // so whatever the log says comes from it
    const packs = stories.map(({ path }) =>
      JSON.parse(readFileSync(join(site, "stories", path, "story.json"), "utf8")),
    );
    // With a page of its own before it begins, which puzzles and the tutorial do not have
    const plain = ({ puzzle, guide }) => !puzzle && !guide;
    const { id, battles, worlds } = packs.find((pack) => pack.battles.some(plain));
    const battle = battles.find(plain);
    await evaluate(`location.hash = "#story=${id}&battle=${battle.id}"`);
    await until(`Boolean(document.querySelector(".setup-screen"))`);
    await evaluate(`document.querySelector(".setup-screen [type=submit]").click()`);
    await until(`Boolean(document.querySelector(".board-area canvas"))`);
    // A: the AI takes over
    await evaluate(`dispatchEvent(new KeyboardEvent("keydown", { key: "a", code: "KeyA", bubbles: true }))`);
    await until(`document.querySelectorAll(".battle-log li").length > 0`);
    done("battle opens offline, the AI answers");

    const tutor = packs.find((pack) => pack.battles.some(({ guide }) => guide));
    if (tutor) {
      const { id: first } = tutor.battles.find(({ guide }) => guide);
      await evaluate(`location.hash = "#story=${tutor.id}&battle=${first}"`);
      await until(
        `Boolean(document.querySelector(".board-area canvas") && document.querySelector(".guide"))`,
      );
      done("tutorial opens offline");
    }

    // Pick a faction and the first squad, then the battle in three dimensions: its code and models are files too
    const arena = packs.find(({ ladders = [], look }) => ladders.length > 0 && look.models);
    if (arena) {
      await evaluate(`location.hash = "#story=${arena.id}&ladder=${arena.ladders[0].id}"`);
      await until(`Boolean(document.querySelector(".setup-screen canvas"))`);
      await evaluate(`document.querySelector(".setup-screen [type=submit]").click()`);
      await evaluate(`document.querySelector(".unit-card button").click()`);
      await evaluate(`document.querySelector(".camp-header .primary").click()`);
      await until(`document.querySelectorAll(".board-area canvas, .board-tag").length === 3`);
      done("ladder opens offline, in three dimensions");

      // What a phone does to a page in the background: the graphics card forgets everything, and so do the canvases that
      // pictures for it were drawn on
      const pictured = arena.battles.find(({ puzzle }) => puzzle) ?? arena.battles[0];
      await evaluate(`{
        const { getContext } = HTMLCanvasElement.prototype;
        window.pens = [];
        HTMLCanvasElement.prototype.getContext = function (...asked) {
          const context = getContext.apply(this, asked);
          if (asked[0] === "2d") window.pens.push(context);
          return context;
        };
      }`);
      await evaluate(`location.hash = "#story=${arena.id}&battle=${pictured.id}"`);
      await until(`document.querySelectorAll(".board-area canvas").length > 0`);
      await sleep(SETTLE);
      const before = await brightness({ send, evaluate });
      await evaluate(`(async () => {
        const card = document.querySelector(".board-area canvas").getContext("webgl2").getExtension("WEBGL_lose_context");
        card.loseContext();
        for (const pen of window.pens) if (!pen.canvas.isConnected) pen.reset();
        await new Promise((done) => setTimeout(done, 300));
        card.restoreContext();
      })()`);
      await sleep(SETTLE);
      const after = await brightness({ send, evaluate });
      if (Math.abs(after / before - 1) > 0.03)
        throw new Error(
          `Brightness ${before.toFixed(1)}, but ${after.toFixed(1)} after the graphics card was lost`,
        );
      done("the battlefield looks the same after the graphics card was lost");
    }

    // Only in a build with world maps (lib/modes.mjs): end a day, reload, and it goes on where it was, also from the start of the story
    const [world] = worlds;
    if (world) {
      const DAY = `document.querySelector(".world-day")?.textContent`;
      await evaluate(`location.hash = "#story=${id}&world=${world.id}"`);
      await until(`Boolean(document.querySelector(".setup-screen [type=submit]"))`);
      await evaluate(`document.querySelector(".setup-screen [type=submit]").click()`);
      await until(`Boolean(${DAY}) && location.hash.includes("save=")`);
      const first = await evaluate(DAY);
      await evaluate(`document.querySelector(".battle-buttons .button:last-child").click()`);
      await until(`${DAY} !== ${JSON.stringify(first)}`);
      const second = await evaluate(DAY);
      // The save is written right after the day has begun
      await until(`new Promise((done) => {
      const open = indexedDB.open("herotactics-saves");
      open.onsuccess = () => {
        const all = open.result.transaction("info").objectStore("info").getAll();
        all.onsuccess = () => {
          open.result.close();
          done(all.result.some(({ kind, day }) => kind === "running" && day === 2));
        };
      };
    })`);
      await send("Page.reload");
      await until(`${DAY} === ${JSON.stringify(second)}`);
      await evaluate(`location.hash = "#story=${id}&saves="`);
      await until(`document.querySelectorAll(".saves li").length === 3`);
      done("a game on the world map survives a reload");
    }

    online = true;
    appendFileSync(join(site, "index.html"), "<!-- next version -->\n");
    // One story changes too, but only its text: the rest must come from what is stored
    const changed = stories.at(0);
    const next = `${changed.id}/next`;
    renameSync(join(site, "stories", changed.path), join(site, "stories", next));
    appendFileSync(join(site, "stories", next, "story.json"), "\n");
    const index = stories.map((entry) => (entry === changed ? { ...entry, path: next } : entry));
    writeFileSync(join(site, "stories/index.json"), JSON.stringify(index));
    asked.length = 0;
    const deploy = (release) => {
      writeFileSync(join(site, "version.json"), JSON.stringify({ version: release }));
      return stampDist(site, release).version;
    };
    const told = (text) => ({ intro: "", points: [`**${text}:** a point`] });
    const change = (version, text) => ({ version, date: "", texts: { en: told(text), de: told(text) } });
    writeFileSync(
      join(site, "changes.json"),
      JSON.stringify([change("99.0.0", "Newest"), change("98.0.0", "Skipped"), change("0.1.0", "Installed")]),
    );
    const version = deploy("99.0.0");
    await send("Page.navigate", { url: "about:blank" });
    await send("Page.navigate", { url });
    await until(`Boolean(document.querySelector(".update button"))`);
    await until(`document.querySelector(".update p").textContent.includes("99.0.0")`);
    // The browser has found the new worker by now, but nobody has asked for its files
    await until(
      `navigator.serviceWorker.getRegistration().then((found) => found.update()).then(() => true, () => true)`,
    );
    await new Promise((later) => setTimeout(later, 1500));
    await evaluate(`document.querySelectorAll(".update button")[1].click()`);
    await until(`document.querySelectorAll("dialog.changes[open] li strong").length > 0`);
    const news = await evaluate(
      `[...document.querySelectorAll("dialog.changes li strong")].map((one) => one.textContent).join(" ")`,
    );
    if (news !== "Newest: Skipped:") throw new Error(`What is new since the installed version: ${news}`);
    await evaluate(`document.querySelector("dialog.changes button").click()`);
    done("what is new: all versions after the installed one, and no older one");
    const early = asked.filter((path) => !["sw.js", "version.json", "changes.json"].includes(path));
    const kept = await evaluate("caches.keys()");
    const same = [...kept].sort().join() === [...current].sort().join();
    if (early.length > 0 || !same) throw new Error(`Loaded unasked: ${early} ${kept}`);
    if (!asked.includes("sw.js")) throw new Error("The browser has not looked for a new worker");
    done("a new version is announced with its number, nothing of it is loaded");
    await evaluate(`window.old = true; document.querySelector(".update button").click()`);
    await until(`!window.old && ${CARDS} && ${STORED}`);
    const after = await evaluate("caches.keys()");
    const renamed = {
      [`factionfall-story-${changed.path}`]: `factionfall-story-${next}`,
    };
    const expected = before.map((name) =>
      name.startsWith("factionfall-shell-") ? `factionfall-shell-${version}` : (renamed[name] ?? name),
    );
    if (after.sort().join() !== expected.sort().join()) throw new Error(`Caches after the update: ${after}`);
    done("update on request with its number, old files removed, stories kept");
    const loaded = asked.filter((path) => path.startsWith("stories/") && path !== "stories/index.json");
    if (loaded.join() !== `stories/${next}/story.json`) throw new Error(`Loaded again: ${loaded}`);
    done("files of a story that did not change are not loaded again");

    // Pages from before 0.40 cannot ask: they leave no such cache, and for them everything is loaded and waits
    await evaluate(`caches.delete("factionfall-update")`);
    appendFileSync(join(site, "index.html"), "<!-- one more -->\n");
    const last = deploy("99.1.0");
    await send("Page.navigate", { url: "about:blank" });
    await send("Page.navigate", { url });
    await until(`navigator.serviceWorker.getRegistration().then((found) => Boolean(found.waiting))`);
    await evaluate(`window.old = true; document.querySelector(".update button").click()`);
    await until(`!window.old && ${CARDS} && ${STORED}`);
    await until(`caches.has("factionfall-shell-${last}")`);
    done("whoever comes from a version that cannot ask gets the new one as before");
  });
} catch (error) {
  problems.push(error.message);
} finally {
  server.closeAllConnections();
  server.close();
}
if (problems.length > 0) fail(problems.join("\n✗ "));
