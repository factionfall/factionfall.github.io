import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { broughtFrom, broughtIn, clashes, hasPlayed, linkWith, take } from "../../src/platform/moved.ts";
import { adoptOldNames } from "../../src/platform/settings.ts";

let stored = new Map<string, string>();
beforeEach(() => {
  stored = new Map();
  const storage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  };
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
});

/** As the old address makes it. */
const link = (settings: unknown, to = "") =>
  `#${new URLSearchParams({ moved: JSON.stringify(settings), to })}`;

test("an army comes along from the old address, and so does the way to where somebody wanted to go", () => {
  const ladder = '{"story":"arena","name":"ä & #=+%"}';
  const brought = broughtFrom(link({ ladder, language: "de" }, "#story=arena&free=tournament"));
  assert.ok(brought);
  assert.equal(brought.to, "#story=arena&free=tournament");
  assert.equal(clashes(brought), false);
  take(brought);
  assert.deepEqual(Object.fromEntries(stored), {
    "factionfall-ladder": ladder,
    "factionfall-language": "de",
  });
});

test("only known settings with text are taken, and nothing that belongs to a server", () => {
  const brought = broughtFrom(link({ speed: "2", ladder: 5, evil: "x", password: "x", serverKey: "x" }));
  assert.ok(brought);
  take(brought);
  assert.deepEqual([...stored.keys()], ["factionfall-speed"]);
  for (const hash of ["", "#story=arena", "#moved=", "#moved={", "#moved=null", "#moved=[]"])
    assert.equal(broughtFrom(hash), null, hash);
});

test("an army that is already here is never replaced unasked", () => {
  const brought = broughtFrom(link({ ladder: "old", language: "de" }));
  assert.ok(brought);
  stored.set("factionfall-language", "en");
  assert.equal(clashes(brought), false);
  stored.set("factionfall-ladder", "new");
  assert.equal(clashes(brought), true);
  stored.set("factionfall-ladder", "old");
  assert.equal(clashes(brought), false);
});

test("what was stored under the old name of the game goes on under the new one, once", () => {
  stored.set("herotactics-ladder", "army").set("herotactics-serverKey", "me").set("herotactics-speed", "1");
  stored.set("factionfall-speed", "2").set("other-ladder", "not ours");
  adoptOldNames();
  assert.deepEqual(Object.fromEntries(stored), {
    "factionfall-ladder": "army",
    "factionfall-serverKey": "me",
    "factionfall-speed": "2",
    "other-ladder": "not ours",
  });
});

test("what is stored here goes as a link into another browser, without what belongs only here", () => {
  assert.equal(hasPlayed(), false);
  const army = '{"story":"arena","name":"ä & #=+%"}';
  for (const [name, value] of Object.entries({ ladder: army, language: "de", password: "x", install: "9" }))
    stored.set(`factionfall-${name}`, value);
  assert.equal(hasPlayed(), true);
  const link = linkWith("https://example.org/game/");
  assert.match(link, /^https:\/\/example\.org\/game\/#moved=\S+$/);
  // As a messenger passes it on
  const brought = broughtIn(`My army:\n${link}\nSee you`);
  assert.deepEqual(brought?.settings, [
    ["language", "de"],
    ["ladder", army],
  ]);
  for (const text of ["", "hello", "https://example.org/", "#moved=", "#moved=%7B%7D"])
    assert.equal(broughtIn(text), null, text);
});
