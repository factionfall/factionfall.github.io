import assert from "node:assert/strict";
import { test } from "node:test";
import { installWay, type Surroundings } from "../../src/platform/install.ts";

const tab: Surroundings = {
  app: false,
  framed: false,
  offered: false,
  apple: false,
  refused: null,
  today: 20_000,
};

test("in a tab it says how to install the game", () => {
  assert.equal(installWay({ ...tab, offered: true }), "button");
  assert.equal(installWay({ ...tab, apple: true }), "share");
});

test("nothing is said where it is installed or where there is no way", () => {
  assert.equal(installWay({ ...tab, app: true, offered: true }), null);
  assert.equal(installWay({ ...tab, app: true, apple: true }), null);
  assert.equal(installWay(tab), null);
  assert.equal(installWay({ ...tab, framed: true, apple: true }), null);
});

test("whoever does not want to is left alone for a while", () => {
  assert.equal(installWay({ ...tab, apple: true, refused: "19990" }), null);
  assert.equal(installWay({ ...tab, apple: true, refused: "19000" }), "share");
});
