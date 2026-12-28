// While the world map is switched off (modes.mjs), the built game has no use for its rules, its AI and its texts, but whoever plays
// only battles still leads there through a few doors. This Vite plugin closes them. Saves about 26 KB (gzip); the repository, the
// dev server and the tests keep everything.
import { join } from "node:path";
import { repoRoot } from "./cli.mjs";

const source = join(repoRoot, "src");

/** Modules that nobody asks for anything without a world. Whatever only they need goes with them. */
export const DOORS = [
  "core/world/apply.ts",
  "core/world/attitude.ts",
  "core/world/clash.ts",
  "core/world/fromStory.ts",
  "core/world/known.ts",
  "core/world/sight.ts",
  "core/world/victory.ts",
  "ai/strategy/play.ts",
];

/** Menu texts, by the first part of their key. */
export const TOPICS = [
  "world",
  "worldEvent",
  "city",
  "rivals",
  "rivalInfo",
  "attitude",
  "building",
  "trade",
  "strength",
  "heading",
  "clock",
  "handover",
  "find",
  "skill",
  "intro",
];

/** The same names, but whoever calls one has found a way that should not be there. */
export function closed(code) {
  const names = [...code.matchAll(/^export (?:const|function) (\w+)/gm)].map(([, name]) => name);
  return [
    'const off = () => { throw new Error("The world map is switched off"); };',
    ...names.map((name) => `export const ${name} = off;`),
  ].join("\n");
}

/** A table of texts without these topics. An entry begins with its key, two spaces in, and ends before the next one. */
export function withoutTopics(code) {
  const entry = new RegExp(`^ {2}"(?:${TOPICS.join("|")})\\.[^"]+":[^]*?(?=^ {2}["/]|^\\})`, "gm");
  return code.replace(entry, "");
}

/** Keys of these topics that code still asks for. */
export const askedFor = (code) => [
  ...new Set(code.match(new RegExp(`["'\`](?:${TOPICS.join("|")})\\.[\\w$]+`, "g")) ?? []),
];

export const worldsOffPlugin = {
  name: "factionfall-worlds-off",
  apply: "build",
  enforce: "pre",
  transform(code, id) {
    const file = id.startsWith(source) ? id.slice(source.length + 1) : "";
    if (DOORS.includes(file)) return { code: closed(code), map: null };
    if (/^i18n\/(?:de|en)\.ts$/.test(file)) return { code: withoutTopics(code), map: null };
    return null;
  },
  generateBundle(_, bundle) {
    const missing = Object.values(bundle).flatMap((chunk) =>
      chunk.type === "chunk" ? askedFor(chunk.code) : [],
    );
    if (missing.length > 0)
      this.error(
        `Texts that are left out of the built game but asked for (scripts/lib/worlds-off.mjs): ${missing.join(" ")}`,
      );
  },
};
