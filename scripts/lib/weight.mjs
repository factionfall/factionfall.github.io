// How much of a built file comes from which module, read from its source map.
import { gzipSync } from "node:zlib";

const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** The numbers of one entry of a source map (Base64 VLQ). */
export function numbersOf(entry) {
  const numbers = [];
  let shift = 0;
  let value = 0;
  for (const sign of entry) {
    const digit = DIGITS.indexOf(sign);
    value |= (digit & 31) << shift;
    if (digit & 32) {
      shift += 5;
      continue;
    }
    numbers.push(value & 1 ? -(value >> 1) : value >> 1);
    shift = 0;
    value = 0;
  }
  return numbers;
}

/** [{ path, bytes, gzip }], largest first. `gzip` shares out what the whole file needs, so the parts add up to it. */
export function weigh(code, { sources, mappings }) {
  const lines = code.split("\n");
  const parts = new Map();
  let source = 0;
  mappings.split(";").forEach((entries, row) => {
    const line = `${lines[row] ?? ""}\n`;
    let column = 0;
    let open = null;
    const close = (end) => {
      if (open) parts.set(open.source, (parts.get(open.source) ?? "") + line.slice(open.start, end));
    };
    for (const entry of entries ? entries.split(",") : []) {
      const [columns, sourcesOn] = numbersOf(entry);
      column += columns;
      close(column);
      source += sourcesOn ?? 0;
      open = sourcesOn === undefined ? null : { source, start: column };
    }
    close(line.length);
  });
  const alone = [...parts].map(([at, text]) => ({
    path: sources[at].replace(/^(?:\.\.\/)+/, ""),
    bytes: text.length,
    gzip: gzipSync(text).length,
  }));
  const share = gzipSync(code).length / alone.reduce((sum, { gzip }) => sum + gzip, 0);
  return alone
    .map((part) => ({ ...part, gzip: Math.round(part.gzip * share) }))
    .sort((a, b) => b.gzip - a.gzip);
}
