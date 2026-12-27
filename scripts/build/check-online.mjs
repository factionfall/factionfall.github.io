#!/usr/bin/env node
// check-online – two people play over the network: starts the real server with the built game, and two headless
// browsers. One begins a game, the other joins with the code, the AI plays for both. In the middle the server is stopped and
// started again and one page is loaded anew. Then a second game, and the way from one to the other. Reports errors of
// the pages, and what the Content Security Policy blocks. Needs Go and an installed Chrome, Chromium or Edge.
//
// Usage:   npm run build && npm run online [-- --shots: pictures in tmp/online/]
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import { withPage } from "../lib/browser.mjs";
import { fail, helpFrom, repoRoot } from "../lib/cli.mjs";

helpFrom(import.meta.url);
const { values } = parseArgs({ options: { shots: { type: "boolean", default: false } } });
const PORT = 4197;
const HOME = `http://localhost:${PORT}/`;
const LIST = "#story=arena&online=tournament";
const work = mkdtempSync(join(tmpdir(), "herotactics-online-"));
const program = join(work, process.platform === "win32" ? "server.exe" : "server");
const data = join(work, "games");
const shots = join(repoRoot, "tmp", "online");
if (values.shots) mkdirSync(shots, { recursive: true });

const built = spawnSync("go", ["-C", join(repoRoot, "server"), "build", "-o", program, "."], {
  encoding: "utf8",
});
if (built.status !== 0) fail(`go build: ${built.stderr || built.error?.message}`);

let server = null;
async function startServer() {
  const site = join(repoRoot, "dist");
  server = spawn(program, ["-open=false", "-port", String(PORT), "-data", data, "-site", site], {
    stdio: "ignore",
  });
  for (let tries = 0; tries < 50; tries++) {
    if (
      await fetch(`${HOME}api/server`).then(
        (answer) => answer.ok,
        () => false,
      )
    )
      return;
    await sleep(100);
  }
  throw new Error("the server does not answer");
}
async function stopServer() {
  const gone = new Promise((done) => server.once("exit", done));
  server.kill();
  await gone;
}
/** Of all games, as they are on the disk. */
const games = () =>
  readdirSync(data)
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(join(data, name), "utf8")));
const lengthOf = (code) => games().find(({ id }) => id === code)?.entries.length ?? 0;

function person(name, { send, evaluate }) {
  /** Answers with what it has waited for. */
  const until = async (expression, seconds = 20) => {
    for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(100)) {
      // A page that is just changing has no context to ask
      const value = await evaluate(expression).catch(() => null);
      if (value) return value;
    }
    const text = await evaluate("document.body.innerText.slice(0, 400)").catch(() => "");
    throw new Error(`${name} waited in vain for ${expression}\n${text}`);
  };
  const say = (text) => console.log(`✓ ${name}: ${text}`);
  const find = (text) =>
    `[...document.querySelectorAll("button, a, summary")].find((one) => one.checkVisibility() && one.textContent.includes(${JSON.stringify(text)}))`;
  return {
    say,
    evaluate,
    until,
    async open(hash) {
      await send("Page.navigate", { url: "about:blank" });
      await send("Page.navigate", { url: HOME + hash });
      await until("document.querySelector('#app')?.childElementCount > 0");
    },
    async press(text) {
      await until(`Boolean(${find(text)})`);
      await evaluate(`${find(text)}.click()`);
    },
    see: (text) => until(`document.body.innerText.includes(${JSON.stringify(text)})`),
    async shot(file) {
      if (!values.shots) return;
      await sleep(400);
      const { data: picture } = await send("Page.captureScreenshot", { format: "jpeg", quality: 80 });
      writeFileSync(join(shots, `${file}.jpg`), Buffer.from(picture, "base64"));
    },
    async setName() {
      const input = 'document.querySelector("input[name=name]")';
      await until(`Boolean(${input})`);
      await evaluate(`${input}.value = ${JSON.stringify(name)}; ${input}.dispatchEvent(new Event("input"));`);
    },
    async begin() {
      await send("Emulation.setDeviceMetricsOverride", {
        ...{ width: 844, height: 390, deviceScaleFactor: 1, mobile: true },
      });
      await send("Page.navigate", { url: HOME });
      await until("document.querySelector('#app')?.childElementCount > 0");
      const settings = { language: "de", speed: "0", detail: "plain", stage: "0" };
      await evaluate(
        `for (const [key, value] of Object.entries(${JSON.stringify(settings)})) localStorage.setItem("herotactics-" + key, value)`,
      );
    },
  };
}

/** What both see in the end. */
const RESULT = "document.querySelector('.battle-screen .battle-info')?.innerText.split('\\n')[0]";

async function play(anna, ben) {
  await Promise.all([anna.begin(), ben.begin()]);
  await anna.open(LIST);
  await anna.see("Noch keine");
  await anna.shot("1-empty");
  await anna.press("Neue Partie");
  await anna.setName();
  await anna.shot("2-new");
  await anna.press("Beginnen");
  const code = await anna.until("document.querySelector('.online-code')?.textContent");
  await anna.shot("3-waiting");
  anna.say(`has begun ${code}`);

  await ben.open(LIST);
  await ben.see("Sucht einen Gegner");
  await ben.shot("4-open");
  await ben.open(`${LIST}&game=${code}`);
  await ben.see("Anna lädt dich ein");
  await ben.setName();
  await ben.shot("5-invited");
  await ben.press("Beitreten");
  const battle = "Boolean(document.querySelector('.battle-screen'))";
  await Promise.all([anna, ben].map(({ until }) => until(battle)));
  ben.say("has joined, and both are in the battle");
  await ben.shot("6-battle");

  const automatic = ({ evaluate }) =>
    evaluate(`document.querySelector(".menu").open = true; ${"[...document.querySelectorAll('button')]"}
      .find((one) => one.getAttribute("aria-pressed") === "false" && one.closest(".menu")).click()`);
  await automatic(anna);
  await automatic(ben);
  while (lengthOf(code) < 6) await sleep(100);
  await stopServer();
  await Promise.race([anna, ben].map(({ see }) => see("Keine Verbindung")));
  anna.say(`the server is gone after ${lengthOf(code)} entries`);
  await startServer();
  await ben.open(`${LIST}&game=${code}`);
  await ben.until(battle);
  await automatic(ben);
  const before = lengthOf(code);
  while (lengthOf(code) < before + 4) await sleep(100);
  ben.say("goes on after a new start of the server and of the page");
  const done = ({ until }) =>
    until(
      "[...document.querySelectorAll('button')].some((one) => one.textContent.includes('Zu den Partien'))",
      70,
    );
  await Promise.all([anna, ben].map(done));
  const ends = await Promise.all([anna, ben].map(({ until }) => until(RESULT)));
  if (ends[0] !== ends[1]) throw new Error(`two different ends: ${ends.join(" / ")}`);
  anna.say(
    `${ends[0]} (${lengthOf(code)} entries, ${(JSON.stringify(games()[0]).length / 1024).toFixed(0)} KB)`,
  );
  await anna.shot("7-end");

  // Both want another one, and it is the same
  await Promise.all([anna, ben].map(({ press }) => press("Revanche")));
  const others = ({ until }) =>
    until(`!location.hash.includes(${JSON.stringify(code)}) && ${battle} && location.hash`);
  const [one, other] = await Promise.all([anna, ben].map(others));
  if (one !== other) throw new Error(`two rematches: ${one} and ${other}`);
  anna.say("plays a rematch");

  // Two more games: from one of them a button leads to the other
  const codes = [];
  for (let number = 0; number < 2; number++) {
    await ben.open(`${LIST}&game=new`);
    await ben.setName();
    await ben.press("Beginnen");
    codes.push(await ben.until("document.querySelector('.online-code')?.textContent"));
    await anna.open(`${LIST}&game=${codes[number]}`);
    await anna.setName();
    await anna.press("Beitreten");
    await anna.until(battle);
  }
  await anna.press("Ben wartet");
  await anna.until(`!location.hash.includes(${JSON.stringify(codes[1])}) && ${battle}`);
  anna.say("has changed to the other game");
  await anna.shot("8-other");
  await anna.open(LIST);
  await anna.see("Beendet");
  await anna.shot("9-list");
}

const begun = performance.now();
let problems = [];
try {
  await startServer();
  // Each browser waits for the other one: whoever is ready first hands over its page
  let anna, over;
  const ready = new Promise((done) => (anna = done));
  const finished = new Promise((done, stop) => (over = { done, stop }));
  const options = { timeout: 100_000 };
  const one = withPage(async (page) => {
    anna(person("Anna", page));
    await finished;
  }, options);
  const two = withPage(async (page) => {
    try {
      await play(await ready, person("Ben", page));
      over.done();
    } catch (error) {
      over.stop(error);
      throw error;
    }
  }, options);
  // Without the server a page may say so
  problems = (await Promise.all([one, two]))
    .flat()
    .filter((text) => !/ERR_CONNECTION|Failed to load/.test(text));
} catch (error) {
  problems.push(error.message);
} finally {
  if (server?.exitCode === null) await stopServer();
  rmSync(work, { recursive: true, force: true });
}
for (const problem of problems) console.error(`✗ ${problem}`);
if (problems.length > 0) process.exit(1);
console.log(`✓ online play works (${((performance.now() - begun) / 1000).toFixed(0)} s)`);
