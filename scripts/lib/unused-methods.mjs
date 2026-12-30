// Leaves methods out of classes that nobody ever calls. A bundler cannot do that by itself: it does not know who asks an object for
// what. Here the question is simpler and the answer safe: a method whose name stands nowhere else, neither in the package nor in the
// code that uses it, as a word or inside a text, cannot be called. What only such methods mention goes with them.
import { parseAst } from "rolldown/parseAst";

/** JavaScript calls these by itself. */
const IMPLICIT = new Set(["constructor", "toString", "valueOf", "toJSON"]);

const wordsOf = (text) => text.match(/[\w$]+/g) ?? [];

/** Goes through everything in a tree once, and tells for each word in which method of a class it stands (undefined = in none). */
function read(code, onMethod, onWord) {
  const visit = (node, method) => {
    if (Array.isArray(node)) {
      for (const one of node) visit(one, method);
      return;
    }
    if (node === null || typeof node !== "object") return;
    switch (node.type) {
      case "MethodDefinition": {
        const named = !node.computed && node.key.type === "Identifier" && !IMPLICIT.has(node.key.name);
        const own = named ? { name: node.key.name, start: node.start, end: node.end } : method;
        if (named) onMethod(own);
        else visit(node.key, method);
        visit(node.value, own);
        return;
      }
      case "Identifier":
      case "PrivateIdentifier":
        onWord(node.name, method);
        return;
      case "Literal":
        if (typeof node.value === "string") for (const word of wordsOf(node.value)) onWord(word, method);
        return;
      case "TemplateElement":
        for (const word of wordsOf(node.value.raw)) onWord(word, method);
        return;
    }
    for (const key in node) if (key !== "type") visit(node[key], method);
  };
  visit(parseAst(code).body, undefined);
}

/** The same modules without these methods. `outside` is all other code that uses them, as text. */
export function withoutUnused(modules, outside) {
  const used = new Set(wordsOf(outside));
  const files = modules.map((code) => {
    const methods = [];
    const words = [];
    read(
      code,
      (method) => methods.push(method),
      (word, method) => words.push([word, method]),
    );
    return { code, methods, words };
  });
  // Whoever is reached reaches others: begin with what stands outside of all methods
  const waiting = new Map();
  const queue = [...used];
  const reach = (word) => {
    if (used.has(word)) return;
    used.add(word);
    queue.push(word);
  };
  for (const [word, method] of files.flatMap(({ words }) => words)) {
    if (method === undefined) reach(word);
    else waiting.set(method.name, (waiting.get(method.name) ?? new Set()).add(word));
  }
  while (queue.length > 0) for (const word of waiting.get(queue.pop()) ?? []) reach(word);
  return files.map(({ code, methods }) => {
    let left = "";
    let from = 0;
    for (const { name, start, end } of methods) {
      if (used.has(name) || start < from) continue;
      left += code.slice(from, start);
      from = end;
    }
    return left + code.slice(from);
  });
}
