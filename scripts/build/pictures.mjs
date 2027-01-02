#!/usr/bin/env node
// pictures – what others see before they play: the preview of a link in messengers and forums, the pictures in the
// install dialog of the browser and in the README, all from a real battle. By hand after a change of the look; the
// pictures are committed, so the build needs no browser. Needs an installed Chrome, Chromium or Edge (or CHROME_PATH).
//
// Usage:   npm run pictures
// Output:  public/pictures/*.jpg, and docs/pictures/*.jpg for the README alone. Look at them before you commit
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { createServer } from "vite";
import { withPage } from "../lib/browser.mjs";
import { fail, helpFrom, repoRoot } from "../lib/cli.mjs";

// Sizes: link previews want 1200 × 630, install dialogs no more than 2.3 to 1. `card`: name and claim over it, no controls
const PICTURES = [
  { file: "social.jpg", width: 1200, height: 630, sharp: 1, card: true },
  { file: "battle-wide.jpg", width: 960, height: 540, sharp: 1.5 },
  { file: "battle-tall.jpg", width: 412, height: 824, sharp: 1.5 },
];
// Only for the README, so not a part of the game: the head of the start page and places of the Arena
const README = [
  { file: "start.jpg", width: 960, height: 265, sharp: 2, address: "", ready: ".title-screen canvas" },
  {
    file: "grove.jpg",
    width: 844,
    height: 475,
    sharp: 1.5,
    free: { place: "heal-grove", other: "darkelves" },
  },
  {
    file: "ponds.jpg",
    width: 844,
    height: 475,
    sharp: 1.5,
    free: { place: "thunder-ponds", own: "dwarves" },
  },
  { file: "pit.jpg", width: 844, height: 475, sharp: 1.5, free: { place: "red-pit", other: "demons" } },
];
const FREE = { own: "humans", other: "orcs", size: "fray", opponent: "normal" };
const CLAIM = "Turn-based hex battles. Free, works offline, no account.";
const ADDRESS = "#story=arena&fight=tournament";
const roles = [
  ...["humans.swordsman.3", "humans.guard.3", "humans.crossbow.2", "humans.priest.2"],
  ...["humans.swordsman.2", "humans.champion.2", "humans.guard", "humans.champion"],
];
// An army in the middle of the tournament, as src/ladder.ts keeps it
const army = {
  story: "arena",
  state: {
    ...{ ladder: "tournament", faction: "humans", difficulty: "normal", seed: 5, won: 7, fought: 7 },
    squads: roles.map((unit, index) => ({ id: `a${index + 1}`, unit, experience: 0 })),
  },
};
// The first pictures of a battle show the camera on its way
const SETTLE = 2500;

helpFrom(import.meta.url);
const logo = Buffer.from(readFileSync(join(repoRoot, "public/icons/logo.svg"))).toString("base64");
const folders = { game: "public/pictures", readme: "docs/pictures" };
for (const folder of Object.values(folders)) mkdirSync(join(repoRoot, folder), { recursive: true });
const all = [
  ...PICTURES.map((picture) => ({ ...picture, folder: folders.game })),
  ...README.map((picture) => ({ ...picture, folder: folders.readme })),
];

const server = await createServer({
  root: repoRoot,
  logLevel: "error",
  server: { port: 0, host: "127.0.0.1" },
});
const problems = [];
try {
  await server.listen();
  const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
  // More browsers at a time and they hang while loading
  const waiting = [...all];
  const worker = async () => {
    for (let picture = waiting.shift(); picture; picture = waiting.shift())
      problems.push(...(await withPage((page) => take(page, url, picture))));
  };
  await Promise.all([worker(), worker(), worker()]);
} catch (error) {
  problems.push(error.message);
} finally {
  await server.close();
}
if (problems.length > 0) fail(problems.join("\n✗ "));

async function take({ send, evaluate, until }, url, picture) {
  const { file, folder, width, height, sharp, card = false, free } = picture;
  const { address = free ? "#story=arena&free=tournament" : ADDRESS, ready = ".battle-screen canvas" } =
    picture;
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: sharp, mobile: true });
  const settings = {
    language: "en",
    speed: "0",
    moved: "9",
    ladder: JSON.stringify(army),
    free: JSON.stringify({ ...FREE, ...free }),
  };
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `for (const [name, value] of Object.entries(${JSON.stringify(settings)}))
      localStorage.setItem("factionfall-" + name, value);`,
  });
  await send("Page.navigate", { url: url + address });
  if (free) await until(`(${press})("Start battle")`);
  await until(`Boolean(document.querySelector(${JSON.stringify(ready)}))`);
  if (file === "start.jpg") await evaluate(`(${headOnly})()`);
  if (card) await evaluate(`(${overlay})(${JSON.stringify(logo)}, ${JSON.stringify(CLAIM)})`);
  await sleep(SETTLE);
  const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 82 });
  const jpeg = Buffer.from(data, "base64");
  writeFileSync(join(repoRoot, folder, file), jpeg);
  console.log(`✓ ${folder}/${file} ${Math.ceil(jpeg.length / 1024)} KB`);
}

// The next three run in the page
function press(text) {
  const button = [...document.querySelectorAll("button, a.button")].find(
    (one) => one.textContent.trim() === text,
  );
  button?.click();
  return Boolean(button);
}

/** Nothing below the stage, and nothing to press: it is only a picture. */
function headOnly() {
  const [header, stage] = [
    document.querySelector(".title-header"),
    document.querySelector(".title-screen canvas"),
  ];
  // The claim would lie over whoever walks by
  for (const one of document.querySelectorAll(
    ".title-header .language, .title-header p, .title-screen button",
  ))
    one.style.display = "none";
  for (const one of document.querySelector(".title-screen").children)
    if (one !== header && !one.contains(stage)) one.style.visibility = "hidden";
}

function overlay(logoData, claim) {
  const add = (parent, name, style) => {
    const element = parent.appendChild(document.createElement(name));
    Object.assign(element.style, style);
    return element;
  };
  for (const one of document.querySelectorAll(
    ".battle-header, .circle-bar, .hud-bottom, .turn-buttons, .board-labels",
  ))
    one.style.display = "none";
  const card = add(document.body, "div", {
    ...{ position: "fixed", inset: "auto 0 0 0", zIndex: 99, display: "flex", alignItems: "center" },
    ...{ gap: "28px", padding: "90px 48px 36px", color: "#f0f1f4", fontFamily: "system-ui, sans-serif" },
    background: "linear-gradient(transparent, rgb(20 22 30 / 88%) 45%)",
  });
  add(card, "img", { width: "112px", height: "112px" }).src = `data:image/svg+xml;base64,${logoData}`;
  const words = add(card, "div", {});
  add(words, "div", { fontSize: "68px", fontWeight: "800", lineHeight: "1.05" }).textContent = "Factionfall";
  add(words, "div", { fontSize: "32px", marginTop: "8px" }).textContent = claim;
}
