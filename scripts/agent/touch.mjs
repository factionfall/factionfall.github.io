#!/usr/bin/env node
// touch – goes through the screens of a story on small phones and lists what a thumb cannot hit or nobody can read:
// buttons that are too small, stick out of the screen, lie under something else or have cut off text.
//
// Usage:   npm run touch -- [--sizes 568x320,667x375,375x667] [--only camp] [--least 40: pixels a button needs] [--shots]
// Output:  one line for each finding with the sizes it was seen at; with --shots also tmp/touch-<screen>-<size>.png
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import { createServer } from "vite";
import { withPage } from "../lib/browser.mjs";
import { fail, helpFrom, repoRoot } from "../lib/cli.mjs";

helpFrom(import.meta.url);
const { values } = parseArgs({
  options: {
    sizes: { type: "string", default: "568x320,667x375,375x667" },
    only: { type: "string" },
    least: { type: "string", default: "40" },
    shots: { type: "boolean", default: false },
  },
});

/** Address, then buttons to press. A screen without its button is reported, not skipped. */
const SCREENS = {
  title: [""],
  tournament: ["#story=arena"],
  camp: ["#story=arena&ladder=tournament"],
  free: ["#story=arena&free=tournament"],
  battle: ["#story=arena&free=tournament", "Kampf beginnen"],
  /** Without an address it goes on where the one before has stopped. */
  menu: [null, "Menü"],
  campaign: ["#story=arena&campaign=old-treaty"],
  talk: ["#story=arena&campaign=old-treaty", "Geschichte beginnen"],
  fire: ["#story=arena&campaign=old-treaty", "Geschichte beginnen", "Überspringen", "☰", "Ins Lager"],
  practice: ["#story=arena&practice="],
  puzzles: ["#story=arena&puzzles="],
  book: ["#story=arena&book="],
  bench: ["#story=arena&bench="],
  watch: ["#story=arena&watch="],
  onslaught: ["#story=arena&onslaught=tournament"],
  daily: ["#story=arena&daily=tournament"],
};
const wanted = Object.entries(SCREENS).filter(
  ([name, [address]]) => !values.only || (name.includes(values.only) && address !== null),
);
if (wanted.length === 0) fail(`--only: one of ${Object.keys(SCREENS).join(", ")}`);

const press = (text) => `(() => {
  const top = [...document.querySelectorAll("dialog[open]")].at(-1) ?? document.querySelector("#app");
  const hit = [...top.querySelectorAll("button, a, summary")].find((one) =>
    [one.textContent.trim(), one.getAttribute("aria-label") ?? ""].some((name) => name.startsWith(${JSON.stringify(text)})));
  hit?.click();
  return Boolean(hit);
})()`;

const findings = (least) => `(() => {
  const top = [...document.querySelectorAll("dialog[open]")].at(-1) ?? document.querySelector("#app");
  const found = [];
  const { innerWidth: wide, innerHeight: high } = window;
  if (document.documentElement.scrollWidth > wide) found.push("page wider than the screen");
  for (const one of top.querySelectorAll("button, a, summary, select, input, label")) {
    if (!one.checkVisibility?.({ visibilityProperty: true, opacityProperty: true })) continue;
    // For keys and screen readers only
    if (one.closest(".visually-hidden") || one.clientWidth < 2) continue;
    // Inside of a label the whole label can be tapped; links within a text are as small as the text
    if (one.matches("input") && one.closest("label")) continue;
    if (one.matches("a") && getComputedStyle(one).display === "inline") continue;
    if (one.matches("label") && !one.querySelector("input") && !one.htmlFor) continue;
    const { left, right, top: up, bottom, width, height } = one.getBoundingClientRect();
    if (width === 0 || height === 0) continue;
    const name = (one.getAttribute("aria-label") || one.textContent.trim() || one.type || "?").replace(/\\s+/g, " ").slice(0, 40);
    const what = one.tagName.toLowerCase() + (one.className ? "." + String(one.className).split(" ")[0] : "") + " “" + name + "”";
    if (width < ${least} || height < ${least}) found.push(what + ": only " + Math.round(width) + " × " + Math.round(height));
    if (left < -1 || right > wide + 1) {
      let scrolls = false;
      for (let on = one.parentElement; on; on = on.parentElement) scrolls ||= /auto|scroll/.test(getComputedStyle(on).overflowX) && on.scrollWidth > on.clientWidth;
      if (!scrolls) found.push(what + ": sticks out at the side");
    }
    if (one.matches("button, a") && one.scrollWidth > one.clientWidth + 1) found.push(what + ": text cut off");
    const [x, y] = [(left + right) / 2, (up + bottom) / 2];
    if (x > 0 && y > 0 && x < wide && y < high) {
      const over = document.elementFromPoint(x, y);
      if (over && !one.contains(over) && !over.contains(one)) found.push(what + ": under " + over.tagName.toLowerCase() + "." + over.className);
    }
  }
  // A whole grid of the same kind counts once
  const kinds = new Map();
  for (const line of new Set(found)) {
    const kind = line.replace(/“.*”/, "");
    kinds.set(kind, [...(kinds.get(kind) ?? []), line]);
  }
  return [...kinds.values()].flatMap((lines) => (lines.length > 3 ? [lines[0] + " and " + (lines.length - 1) + " more"] : lines));
})()`;

const server = await createServer({
  root: repoRoot,
  logLevel: "error",
  server: { port: 0, host: "127.0.0.1" },
});
await server.listen();
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const seen = new Map();
const problems = [];

async function walk({ send, evaluate, until }, size) {
  const [width, height] = size.split("x").map(Number);
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: true });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `if (location.protocol !== "about:") {
      localStorage.setItem("factionfall-language", "de");
      // No scene before the battle
      localStorage.setItem("factionfall-prelude", '{"left":9,"seen":[]}');
    }`,
  });
  for (const [name, [address, ...steps]] of wanted) {
    if (address !== null) {
      // Only another hash would keep the page and what is open on it
      await send("Page.navigate", { url: "about:blank" });
      await send("Page.navigate", { url: base + address });
      await until(
        `Boolean(document.querySelector("#app > *") && !document.querySelector("#app[aria-busy]"))`,
      );
      await sleep(400);
    }
    for (const step of steps) {
      await until(press(step));
      await sleep(900);
    }
    for (const finding of await evaluate(findings(Number(values.least)))) {
      const line = `${name}: ${finding}`;
      // The same button is a little wider on a wider screen
      const key = line.replace(/\d+ × \d+/, "");
      const entry = seen.get(key) ?? { line, sizes: [] };
      entry.sizes.push(size);
      seen.set(key, entry);
    }
    if (!values.shots) continue;
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    mkdirSync(join(repoRoot, "tmp"), { recursive: true });
    writeFileSync(join(repoRoot, "tmp", `touch-${name}-${size}.png`), Buffer.from(data, "base64"));
  }
}

try {
  const runs = values.sizes
    .split(",")
    .map((size) => withPage((page) => walk(page, size), { timeout: 60_000 }));
  for (const run of await Promise.all(runs)) problems.push(...run);
} catch (error) {
  problems.push(error.message);
} finally {
  await server.close();
}
for (const { line, sizes } of [...seen.values()].sort((a, b) => a.line.localeCompare(b.line)))
  console.log(`${line} (${sizes.join(", ")})`);
if (problems.length > 0) fail(problems.join("\n✗ "));
console.log(`✓ ${wanted.length} screens, ${seen.size} findings`);
