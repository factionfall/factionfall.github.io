import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { readPack, storiesRoot } from "../../scripts/lib/stories.mjs";
import { checkTown, townKeys } from "../../scripts/lib/town-checks.mjs";

const pack = await readPack(join(storiesRoot, "arena"));
const things = new Set();
const withTown = (change) => ({
  ...pack,
  look: {
    ...pack.look,
    models: { ...pack.look.models, town: { ...pack.look.models.town, ...change } },
  },
});

test("every structure of a map has a picture and something to say", () => {
  assert.deepEqual(checkTown(pack, things), []);
  const { structures } = pack.campaigns[0].acts.find(({ realm }) => realm).realm;
  const keys = townKeys(pack);
  for (const { id } of structures) assert.ok(keys.includes(`structure.${id}.said.1`));
  for (const key of keys) assert.ok(pack.texts.en[key] && pack.texts.de[key], key);
});

test("a story without settlements from the inside needs nothing", () => {
  const plain = withTown({});
  delete plain.look.models.town;
  assert.deepEqual([checkTown(plain, things), townKeys(plain)], [[], []]);
});

test("whatever is missing, wrong or outside is found", () => {
  const { buildings, pet, peoples } = pack.look.models.town;
  const [[first, building], ...rest] = Object.entries(buildings);
  const found = (change, words) =>
    assert.ok(
      checkTown(withTown(change), things).some((one) => one.includes(words)),
      words,
    );
  found({ buildings: Object.fromEntries(rest) }, `"${first}" is missing`);
  found({ buildings: { ...buildings, tavern: building } }, `"tavern" is unknown`);
  found({ buildings: { ...buildings, [first]: { ...building, at: [120, 10] } } }, "is outside");
  found({ buildings: { ...buildings, [first]: { ...building, extra: [] } } }, "nothing to see");
  found({ pet: { ...pet, voice: "nobody" } }, "nobody sounds like");
  found({ camp: { recruit: "tavern", gear: first, terrain: "grass" } }, `unknown building "tavern"`);
  found({ camp: { recruit: first, gear: first, terrain: "cheese" } }, `unknown terrain "cheese"`);
  const [people] = Object.keys(peoples);
  found(
    { peoples: { ...peoples, [people]: { ...peoples[people], paint: [["red", "#ffffff"]] } } },
    "not a colour",
  );
});
