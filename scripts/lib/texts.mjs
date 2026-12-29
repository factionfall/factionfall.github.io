// The menu texts, packed for the built game, as a Vite plugin. Both languages have the same keys, and as two objects every key would
// be in the code twice. Here they are there once, with the topic only where it changes, and the texts follow in the same order.
// Saves about 7 KB (gzip). The dev server and the tests keep the two objects.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { repoRoot } from "./cli.mjs";

const folder = join(repoRoot, "src/i18n");
const topicOf = (key) => key.slice(0, key.indexOf("."));

/** One line for each entry. Sorted, so that a topic stands together. */
function lines(entries) {
  const broken = entries.find((entry) => entry.includes("\n"));
  if (broken !== undefined) throw new Error(`A menu text with a line break cannot be packed: ${broken}`);
  return JSON.stringify(entries.join("\n"));
}

export function packedKeys(keys) {
  return lines(
    keys.map((key, at) =>
      at > 0 && topicOf(keys[at - 1]) === topicOf(key) ? key.slice(key.indexOf(".")) : key,
    ),
  );
}

/** The two modules as code, without the texts of these topics. */
export function packed({ en, de }, without = []) {
  const keys = Object.keys(en)
    .filter((key) => !without.includes(topicOf(key)))
    .sort();
  const table = (texts) => `table(${lines(keys.map((key) => texts[key]))})`;
  return {
    en: `let topic = "";
const keys = ${packedKeys(keys)}.split("\\n").map((key) => {
  if (key[0] === ".") return topic + key;
  topic = key.slice(0, key.indexOf("."));
  return key;
});
export const table = (texts) => Object.fromEntries(texts.split("\\n").map((text, at) => [keys[at], text]));
export const en = ${table(en)};
`,
    de: `import { table } from "./en.ts";
export const de = ${table(de)};
`,
  };
}

export const textsPlugin = (without = []) => {
  // Not imported above: the dev server would start anew with every changed text, as with its own configuration
  const read = async (language) =>
    (await import(pathToFileURL(join(folder, `${language}.ts`)).href))[language];
  let modules;
  return {
    name: "factionfall-texts",
    apply: "build",
    enforce: "pre",
    async buildStart() {
      modules = packed({ en: await read("en"), de: await read("de") }, without);
    },
    transform(_, id) {
      const language = ["en", "de"].find((name) => id === join(folder, `${name}.ts`));
      return language ? { code: modules[language], map: null } : null;
    },
  };
};
