import type { TextTable } from "../../../../src/story/types.ts";

/** Lines of a conversation, or of what is said during a battle, one after the other. */
export const numbered = (start: string, ...lines: readonly string[]): TextTable =>
  Object.fromEntries(lines.map((line, index) => [`${start}.${index + 1}`, line]));
