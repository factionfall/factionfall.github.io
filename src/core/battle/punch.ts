// Boxing gloves on a spring (GAME_DESIGN §6): whoever stands beside the box can set it off, and the glove shoots out on the other side.
// The first one it meets there is hit and flies straight on. So it pushes as far as nobody can, but only along its own line.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { type Hex, hexKey, sameHex } from "../hex.ts";
import type { Rules } from "../rules.ts";
import { burstDamageOf } from "./attack.ts";
import { boltPath } from "./engine.ts";
import { explode, stepFrom } from "./explode.ts";
import type { Luck } from "./luck.ts";
import { moveAlong, wayFrom } from "./shove.ts";
import { type BattleState, isStanding, type Squad } from "./state.ts";
import { holdsOut } from "./wind.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Box = {
  readonly obstacle: string;
  readonly hex: Hex;
  readonly punches: NonNullable<ObstacleDef["punches"]>;
};

/** Also for the display, which knows only the event. */
export const afterPunch = (
  battle: BattleState,
  { hex, leaves }: Pick<Extract<BattleEvent, { type: "glovePunched" }>, "hex" | "leaves">,
): BattleState => ({ ...battle, obstacles: { ...battle.obstacles, [hexKey(hex)]: leaves } });

export function punch(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  { obstacle, hex, punches }: Box,
  luck: Luck,
): Step | RuleError {
  const { attack, force, leaves } = punches;
  const standsOn = ({ squads }: BattleState, on: Hex) =>
    squads.find((one) => isStanding(one) && sameHex(one.hex, on));
  const to = boltPath(before, squad.hex, hex, punches).find(
    (on) => standsOn(before, on) || before.obstacles[hexKey(on)] !== undefined,
  );
  if (!to) return "noEffect";
  const damage = (other: Squad) => burstDamageOf(rules, before, other, attack);
  const area = { hexes: [to], damage, way: stepFrom(squad.hex, hex) };
  const hit = explode(rules, afterPunch(before, { hex, leaves }), squad, area, luck);
  // Against a wall it would only be wasted
  if (hit.events.length === 0) return "noEffect";
  const punched = { type: "glovePunched", squad: squad.id, obstacle, hex, to, leaves } as const;
  const events: BattleEvent[] = [punched, ...hit.events];
  const target = standsOn(hit.battle, to);
  if (!target || holdsOut(rules, target)) return { battle: hit.battle, events };
  const moved = moveAlong(rules, hit.battle, target, wayFrom(hex, to, force), force);
  if (!moved) return { battle: hit.battle, events };
  if (moved.path.length > 1) events.push({ type: "squadCarried", squad: target.id, path: moved.path });
  return { battle: moved.battle, events: [...events, ...moved.events] };
}
