// What both sides wear (src/battleColours.ts): nobody can mix them up, also where they are of the same people.
import assert from "node:assert/strict";
import { test } from "node:test";
import { coloursIn } from "../src/battleColours.ts";

const factions = {
  reds: { colour: "#cc0000", away: "#eeeeee" },
  blues: { colour: "#0000cc", away: "#eeee00" },
  guards: { colour: "#aa3333", like: "reds" },
  mixed: { colour: "#777777" },
} as const;

test("different peoples keep their colours", () => {
  assert.equal(coloursIn(factions, { attacker: "reds", defender: "blues" }), factions);
  assert.equal(coloursIn(factions, { attacker: "mixed", defender: "guards" }), factions);
});

test("whoever is attacked by their own people wears the other colours, and the attacker keeps theirs", () => {
  const guards = coloursIn(factions, { attacker: "reds", defender: "guards" });
  assert.equal(guards.reds?.colour, "#cc0000");
  assert.equal(guards.guards?.colour, "#eeeeee");
  // Both sides need a faction each, so the attacker fights under another name
  const same = coloursIn(factions, { attacker: "mixed", defender: "blues" }, "blues");
  assert.equal(same.mixed?.colour, "#0000cc");
  assert.equal(same.blues?.colour, "#eeee00");
});
