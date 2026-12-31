// How hard a squad hits just now, compared with how hard it usually does, whoever the target is (GAME_DESIGN §6).
import { type Hex, hexKey } from "../hex.ts";
import { type Rules, terrainDef, unitDef } from "../rules.ts";
import { fervourOf } from "./fervour.ts";
import { forceOf } from "./force.ts";
import { rallyAt } from "./rally.ts";
import { servedAt } from "./serve.ts";
import type { BattleState, Squad } from "./state.ts";

/** Percent. */
export const WOUNDED = -25;

/** Ground on which everything counts for more: what one does there, and what one gets. */
export function fierceAt(rules: Rules, { board }: Pick<BattleState, "board">, hex: Hex): number {
  const field = board[hexKey(hex)];
  return field ? (terrainDef(rules, field.terrain).fierce ?? 0) : 0;
}

/** Below half of its health a squad does less, or more if it has fury. */
export function woundsOf(rules: Rules, { unit, health }: Pick<Squad, "unit" | "health">): number {
  const { health: most, fury } = unitDef(rules, unit);
  return health * 2 < most ? (fury ?? WOUNDED) : 0;
}

/** Percent on all that it does: where it stands, how it fares, and who has fallen. Added together. */
export const ownModifiers = (rules: Rules, battle: BattleState, squad: Squad): number =>
  rallyAt(rules, battle, squad.hex) +
  servedAt(rules, battle, squad.hex, squad.side) +
  fervourOf(rules, battle, squad) +
  fierceAt(rules, battle, squad.hex) +
  woundsOf(rules, squad);

/**
 * Percent that its next attack does more or less than usual. Without what depends on the target, and without what
 * everybody has at once: that sets nobody apart.
 */
export const mightOf = (rules: Rules, battle: BattleState, squad: Squad): number =>
  Math.floor(((100 + ownModifiers(rules, battle, squad)) * (100 + forceOf(rules, squad))) / 100) - 100;
