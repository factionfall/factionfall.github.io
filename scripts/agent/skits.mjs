#!/usr/bin/env node
// skits – the scenes of the title screen, and those before a battle without the armies, as pictures: one row for each scene, one column for each moment.
//
// Usage:   npm run skits -- [chase keg …] [--story arena] [--times 1500,3000] [--many 6] [--size 380x170] [--out tmp/skits.png]
//          Missing times: spread evenly over the scene
// Output:  path of the picture
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { createServer } from "vite";
import { withPage } from "../lib/browser.mjs";
import { fail, helpFrom, repoRoot } from "../lib/cli.mjs";

helpFrom(import.meta.url);
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    story: { type: "string", default: "arena" },
    times: { type: "string" },
    many: { type: "string", default: "6" },
    size: { type: "string", default: "380x170" },
    out: { type: "string", default: "tmp/skits.png" },
  },
});
const [width, height] = values.size.split("x").map(Number);
if (!(width > 0 && height > 0)) fail("--size is like 380x170");

/** Runs in the page. */
async function draw({ story, ids, times, many, width, height }) {
  const index = await (await fetch("/stories/index.json")).json();
  const { path } = index.find(({ id }) => id === story);
  const pack = await (await fetch(`/stories/${path}/story.json`)).json();
  const { models, theme } = pack.look;
  const known = [...(models?.skits?.skits ?? []), ...(models?.preludes ?? [])].map(({ id }) => id);
  for (const id of ids) if (!known.includes(id)) throw new Error(`No scene ${id}: ${known.join(" ")}`);
  const code = await import("/src/view3d/open.ts");
  const kit = code.readKit(await (await fetch(`/stories/${path}/look/${models.kit}`)).arrayBuffer());
  document.body.style.cssText =
    "margin:0;background:#222b3c;color:white;font:12px sans-serif;overflow:visible";
  document.documentElement.style.overflow = "visible";
  document.body.replaceChildren();
  for (const id of ids.length > 0 ? ids : known) {
    const { lasts } = [...models.skits.skits, ...(models.preludes ?? [])].find((skit) => skit.id === id);
    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:4px;margin-bottom:4px;width:max-content";
    document.body.append(row);
    const moments = times ?? Array.from({ length: many }, (_, index) => (lasts * (index + 0.5)) / many);
    for (const now of moments) {
      const cell = document.createElement("div");
      cell.style.cssText = `position:relative;flex:none;width:${width}px;height:${height}px;background:#33415c;overflow:hidden`;
      row.append(cell);
      const stage = new code.Theatre(cell, { kit, models, theme, still: true, onShake() {}, only: id });
      stage.resize(width, height);
      stage.showAt(now);
      // Only so many can be drawn at once: keep the picture, not the stage
      const picture = document.createElement("canvas");
      const from = cell.querySelector("canvas");
      [picture.width, picture.height] = [from.width, from.height];
      picture.style.cssText = `position:absolute;inset:0;width:${width}px;height:${height}px`;
      picture.getContext("2d").drawImage(from, 0, 0);
      const signs = cell.querySelector(".signs").cloneNode(true);
      stage.close();
      const note = document.createElement("small");
      note.textContent = `${id} ${Math.round(now)}`;
      note.style.cssText = "position:absolute;left:4px;top:2px;opacity:.6";
      cell.replaceChildren(picture, signs, note);
    }
  }
  return [document.body.scrollWidth, document.body.scrollHeight];
}

const server = await createServer({ root: repoRoot, logLevel: "error", server: { port: 0 } });
await server.listen();
const out = resolve(repoRoot, values.out);
const task = {
  ...{ story: values.story, ids: positionals, times: values.times?.split(",").map(Number) ?? null },
  ...{ many: Number(values.many), width, height },
};
try {
  const problems = await withPage(
    async ({ send, evaluate, until }) => {
      await send("Page.navigate", { url: new URL("/", server.resolvedUrls.local[0]).href });
      await until(`document.querySelector(".title-screen") !== null`);
      const [wide, high] = await evaluate(`(${draw})(${JSON.stringify(task)})`);
      const clip = { x: 0, y: 0, width: wide, height: high, scale: 1 };
      const { data } = await send("Page.captureScreenshot", { clip, captureBeyondViewport: true });
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, Buffer.from(data, "base64"));
    },
    { timeout: 180_000 },
  );
  for (const problem of problems) console.error(`✗ ${problem}`);
  if (problems.length > 0) process.exitCode = 1;
  else console.log(`✓ ${out}`);
} finally {
  await server.close();
}
