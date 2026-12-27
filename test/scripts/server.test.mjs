import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

test("the title screen and the guide name the files that a release has", () => {
  const build = read("scripts/build/server.mjs");
  // `pack(…, "linux")` becomes linux.tar.gz
  const files = [...build.matchAll(/^await pack\(.*, "([\w-]+)"\);$/gm)].map(([, name]) => `${name}.tar.gz`);
  assert.ok(files.length >= 3 && build.includes("-windows.exe"));
  const linked = [...read("src/network.ts").matchAll(/file\("(.+?)"\)/g)].map(([, name]) => name);
  assert.equal(linked.length, 3);
  for (const name of linked) {
    assert.ok([...files, "windows.exe"].includes(name), name);
    assert.ok(read("docs/SERVER.md").includes(`herotactics-server-${name}`), name);
  }
});

test("the server marks the page as the game expects it", () => {
  assert.ok(read("server/site.go").includes('<meta name="herotactics-server"'));
  assert.ok(read("src/platform/server.ts").includes('meta[name="herotactics-server"]'));
});
