// Whether it is wise to stay on a seesaw (ARCHITECTURE §6). The search sees only the next enemy, and any of them can step onto the
// other end.
import { otherEnd, toss } from "../../core/battle/seesaw.ts";
import { type BattleState, findSquad, isStanding, type Squad } from "../../core/battle/state.ts";
import { distance, sameHex } from "../../core/hex.ts";
import type { Rules } from "../../core/rules.ts";

/** Health and shield that this one would lose if an enemy came to the other end. 0 if none can. */
export function tossHarm(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  speedOf: (unit: string) => number,
): number {
  const end = otherEnd(rules, battle, squad.hex);
  if (!end || battle.squads.some((one) => isStanding(one) && sameHex(one.hex, end))) return 0;
  // As the crow flies: whoever has to go around may be too late, which is good enough for a risk
  const comes = battle.squads.find(
    (one) => one.side !== squad.side && isStanding(one) && distance(one.hex, end) <= speedOf(one.unit),
  );
  if (!comes) return 0;
  const after = findSquad(toss(rules, battle, comes.id, end).battle, squad.id);
  return squad.health + squad.shield - (after ? after.health + after.shield : 0);
}
