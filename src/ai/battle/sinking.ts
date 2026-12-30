// What it is worth to be out of quicksand (ARCHITECTURE §6). Nobody is lost before the end of their third turn there, and the search does
// not look that far: so whoever sinks counts as lost in part, the deeper the more, and less if they get out alone or a friend is close.
import { LOST, paceOf, STUCK, sinksAt } from "../../core/battle/sink.ts";
import { type BattleState, isStanding, type Squad } from "../../core/battle/state.ts";
import { distance, type Hex, hexKey } from "../../core/hex.ts";
import { moveCostOf, type Rules, terrainDef } from "../../core/rules.ts";

/** Percent of what a squad is worth. */
const WALKS_OUT = 8;
const TOO_FAR = 40;
const HELPED = 45;
const ALONE = 90;

/** Of all boards that are looked at: most have no quicksand, and it does not move. */
const known = new WeakMap<BattleState["board"], readonly Hex[] | null>();
function firmOn(rules: Rules, { board }: BattleState): readonly Hex[] | null {
  const before = known.get(board);
  if (before !== undefined) return before;
  const fields = Object.values(board);
  const sinks = (terrain: string) => terrainDef(rules, terrain).sinks !== undefined;
  const firm = fields.some(({ terrain }) => sinks(terrain))
    ? fields.flatMap(({ hex, terrain }) => (sinks(terrain) ? [] : [hex]))
    : null;
  known.set(board, firm);
  return firm;
}

/** Percent of its worth that a squad has as good as lost. */
export function sinkingAway(
  rules: Rules,
  battle: BattleState,
  standing: readonly Squad[],
  squad: Squad,
  speedOf: (unit: string) => number,
): number {
  if (squad.sunk === 0 || squad.sunk >= LOST) return 0;
  const firm = firmOn(rules, battle);
  if (!firm || sinksAt(rules, battle, squad.hex) === undefined) return 0;
  if (squad.sunk < STUCK && getsOut(rules, battle, standing, squad, firm)) return WALKS_OUT;
  // As the crow flies, which is good enough for a hope
  const helped = standing.some(
    (one) =>
      one.side === squad.side &&
      one.id !== squad.id &&
      one.sunk < STUCK &&
      one.stun !== "coming" &&
      distance(one.hex, squad.hex) <= speedOf(one.unit) + 1,
  );
  if (squad.sunk < STUCK) return helped ? Math.floor(TOO_FAR / 2) : TOO_FAR;
  return helped ? HELPED : ALONE;
}

/** With its next turn, if nobody gets in its way: every hex before the last one is quicksand as well. */
function getsOut(
  rules: Rules,
  battle: BattleState,
  standing: readonly Squad[],
  squad: Squad,
  firm: readonly Hex[],
): boolean {
  const costOf = (hex: Hex) => {
    const field = battle.board[hexKey(hex)];
    return field ? moveCostOf(rules, squad.unit, field.terrain) : null;
  };
  const within = costOf(squad.hex) ?? 1;
  const pace = paceOf(rules, battle, squad);
  return firm.some((hex) => {
    const steps = distance(hex, squad.hex);
    if ((steps - 1) * within + 1 > pace) return false;
    const last = costOf(hex);
    if (last === null || (steps - 1) * within + last > pace || battle.obstacles[hexKey(hex)]) return false;
    return !standing.some((one) => hexKey(one.hex) === hexKey(hex));
  });
}
