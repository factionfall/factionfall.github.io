// How much harder or weaker than usual a squad hits (GAME_DESIGN §6). Everybody sees it above its head and in the order.
import assert from "node:assert/strict";
import { test } from "node:test";
import { mightOf } from "../../../src/core/battle/might.ts";
import { findSquad, type Squad } from "../../../src/core/battle/state.ts";
import { fromOffset, hexKey } from "../../../src/core/hex.ts";
import { unitDef } from "../../../src/core/rules.ts";
import { at, battleOf, rules } from "../../fixtures/battle.ts";

const most = unitDef(rules, "welder").health;

/** That of a welder, and what it does to an unhurt one beside it. */
function look(change: Partial<Squad>, beacon = false) {
  const { battle } = battleOf([at("welder", 1, 2)], [at("welder", 2, 2)], { a1: change });
  assert.ok(battle);
  const obstacles = beacon ? { [hexKey(fromOffset(0, 2))]: "beacon" } : {};
  const now = { ...battle, obstacles };
  const squad = findSquad(now, "a1");
  assert.ok(squad);
  return mightOf(rules, now, squad);
}

test("as usual, wounded, roused, and beside a banner", () => {
  assert.equal(look({}), 0);
  assert.equal(look({ health: Math.ceil(most / 2) - 1 }), -25);
  assert.equal(look({ health: Math.ceil(most / 2) }), 0);
  assert.equal(look({ boost: 100 }), 100);
  assert.equal(look({}, true), 50);
});

test("where it stands and how it fares are added, what it is roused by counts on top of that", () => {
  assert.equal(look({ health: 1 }, true), 25);
  assert.equal(look({ health: 1, boost: 100 }, true), 150);
  assert.equal(look({ health: 1, boost: 100 }), 50);
});
