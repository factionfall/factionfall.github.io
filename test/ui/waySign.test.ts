// Whoever builds a puzzle chooses ground and obstacles by their name: no two may look the same there.
import assert from "node:assert/strict";
import { test } from "node:test";
import { LANGUAGES, setLanguage } from "../../src/i18n/i18n.ts";
import { groundName, obstacleName } from "../../src/ui/waySign.ts";
import arena from "../../stories/arena/story.ts";

test("no two grounds and no two obstacles of the Arena have the same name in the workshop", () => {
  for (const { id: language } of LANGUAGES) {
    setLanguage(language);
    const grounds = arena.terrain.map(({ id }) => groundName(arena, id));
    const obstacles = (arena.obstacles ?? []).map(({ id }) => obstacleName(arena, id));
    for (const names of [grounds, obstacles])
      assert.deepEqual(
        names.filter((name, at) => names.indexOf(name) !== at),
        [],
        language,
      );
  }
  setLanguage("en");
});

test("the sign says where it leads, also as long as it is dry", () => {
  const signs = ["geyser-east", "geyser-west-hot", "raft-west", "bed-up", "grass"];
  assert.deepEqual(
    signs.map((id) => groundName(arena, id).replace(/[^→↗↖←↙↘]/g, "")),
    ["→", "←", "←", "↗", ""],
  );
});
