// What the chapters of the campaign are put together from.
import type { ConditionDef, LineDef } from "../../src/story/campaign.ts";

/** Whose colours the company wears. */
export const outcasts = "outcasts";
/** That was the answer. */
export const chose = (choice: string, is: string): ConditionDef => ({ choice, is });
/** Only said if that was done before. */
export const only = (when: ConditionDef, who: string | null): LineDef => ({ who, when });
/** Who says the lines, one after the other. Null: it is told. */
export const said = (...who: readonly (string | null | LineDef)[]) => ({
  lines: who.map((one): LineDef => (one === null || typeof one === "string" ? { who: one } : one)),
});
export const at = (unit: string, column: number, row: number) => ({ unit, column, row });
export const by = (who: string, unit: string, column: number, row: number) => ({ who, unit, column, row });
export const rowsOf = (obstacle: string, column: number, rows: readonly number[]) =>
  rows.map((row) => ({ obstacle, column, row }));
/** Leaders of whole peoples, but an army that has only just been raised has to stand up to them. */
export const tired = <T extends { readonly unit: string }>(squad: T, health: number) => ({
  ...squad,
  health,
});
